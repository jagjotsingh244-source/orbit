// Usage, from the repo's root: node docs/evals/reasoning-judge/run.ts <name> [model]
// Saves each case as a real goal waiting on a reply, runs the app's own teach() on it (its context,
// prompts, CLI call and parser) and compares the mark. One model call a case, on your own plan.
// Writes replies/<name>.json, then prints the score. `score <name>` prints a saved run's score again, and
// `cases` writes CASES.md, the readable list, from cases.ts.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { choose } from '../../../src/main/cli/index.ts';
import { addMessage, createGoal, openGoal, saveGoal } from '../../../src/main/storage/index.ts';
import { teach } from '../../../src/main/teach/index.ts';
import { cases, questions, type Mark } from './cases.ts';

const here = import.meta.dirname;
const prompts = join(here, '..', '..', '..', 'prompts');
type Row = { n: number; got: Mark | 'failed'; seconds: number; reply: string };
const file = (name: string) => join(here, 'replies', `${name}.json`);

async function one({ n, q, a }: (typeof cases)[number]): Promise<Row> {
  const root = mkdtempSync(join(tmpdir(), 'orbit-eval-'));
  const start = Date.now();
  const seconds = () => Math.round((Date.now() - start) / 1000);
  try {
    const slug = createGoal(root, q.goal);
    writeFileSync(join(root, slug, 'plan.md'), `# Plan: ${q.goal}\n\n- [ ] ${q.concept}: ${q.why}\n`);
    saveGoal(root, slug, { ...openGoal(root, slug).goal, phase: 'teach' });
    const say = (role: 'tutor' | 'learner', text: string, answer?: string, sure?: string) => addMessage(root, slug, role, text, 0, answer, undefined, sure);
    if (q.stage === 'lesson') { // the story stage is already behind them
      say('tutor', 'You have seen this idea at work in an everyday story.');
      say('learner', 'Yes, that makes sense to me.');
      say('tutor', 'Your reasoning about the story holds, so here is the lesson.', 'right');
    }
    say('tutor', q.asked);
    say('learner', a.text, undefined, a.sure);
    await teach({ root, slug, cli: 'claude', prompts });
    // The reply is the last marked message of the concept (finishing the last concept adds a TeachBack message after it).
    const reply = openGoal(root, slug).chat.findLast((m) => m.role === 'tutor' && m.concept === 0 && m.answer)!;
    return { n, got: reply.answer as Mark, seconds: seconds(), reply: reply.text };
  } catch (e) {
    return { n, got: 'failed', seconds: seconds(), reply: String(e) };
  } finally { rmSync(root, { recursive: true, force: true }); }
}

function score(name: string) {
  const rows: Row[] = JSON.parse(readFileSync(file(name), 'utf8'));
  const all = rows.map((r) => ({ ...r, ...cases[r.n - 1] })).filter((r) => r.got !== 'failed');
  const sound = all.filter((r) => r.a.mark === 'right');
  const not = all.filter((r) => r.a.mark !== 'right');
  const line = (label: string, xs: typeof all, ok: (r: (typeof all)[number]) => boolean) => console.log(`${label}: ${xs.filter(ok).length} of ${xs.length}`);
  console.log(`\n${name}: ${all.length} of ${cases.length} cases ran`);
  line('Same mark', all, (r) => r.got === r.a.mark);
  line('Sound reasoning let through', sound, (r) => r.got === 'right');
  line('Everything else held back', not, (r) => r.got !== 'right');
  for (const k of new Set(all.map((r) => r.a.kind))) line(`  ${k}`, all.filter((r) => r.a.kind === k), (r) => r.got === r.a.mark);
  for (const r of all.filter((r) => r.got !== r.a.mark)) console.log(`  #${r.n} ${r.q.id}, ${r.a.kind}: expected ${r.a.mark}, got ${r.got}`);
  const s = all.map((r) => r.seconds).sort((x, y) => x - y);
  console.log(`Seconds a call: median ${s[s.length >> 1]}, longest ${s.at(-1)}`);
}

// CASES.md, for reading and checking the marks.
function list() {
  const quote = (t: string) => t.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');
  let n = 0;
  return `# The 40 cases\n\nMade from [cases.ts](cases.ts) with \`node docs/evals/reasoning-judge/run.ts cases\`.\n\n` +
    'Each answer has the mark it should get: **right** moves on, **wrong** is corrected and asked again, **none** counts for nothing (a question, or no reason given yet), **skip** moves on as skipped.\n\n' +
    questions.map((q, i) => `## Question ${i + 1}: ${q.concept} (${q.stage})\n\n${quote(q.asked)}\n\n` +
      q.answers.map((a) => `**${++n}.** ${a.sure ? `*${a.sure}:* ` : ''}${a.text}\n\n→ **${a.mark}** (${a.kind}). ${a.because}\n`).join('\n')).join('\n');
}

const [name, model] = process.argv.slice(2);
if (!name) { console.log('Give the run a name.'); process.exit(1); }
if (name === 'cases') { writeFileSync(join(here, 'CASES.md'), list()); process.exit(0); }
if (name === 'score') { score(model); process.exit(0); }
choose({ model });
const done: Row[] = existsSync(file(name)) ? JSON.parse(readFileSync(file(name), 'utf8')).filter((r: Row) => r.got && r.got !== 'failed') : [];
const left = cases.filter((c) => !done.some((r) => r.n === c.n)); // a run that stopped picks up where it was
mkdirSync(join(here, 'replies'), { recursive: true });
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let c = left.shift(); c; c = left.shift()) {
    const r = await one(c);
    done.push(r);
    writeFileSync(file(name), JSON.stringify(done.sort((x, y) => x.n - y.n), null, 1) + '\n');
    console.log(`#${r.n} ${c.q.id}, ${c.a.kind}: expected ${c.a.mark}, got ${r.got} (${r.seconds}s)`);
  }
}));
score(name);

// A plan.md the learner edited by hand into something the app can't read (plan.md is theirs to open).
// It must stop only its own goal, say which line is wrong, and never be written over. The real
// main process runs here, through the handlers the window calls; only Electron itself is a stand-in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Phase } from '../src/main/storage/index.ts';
import { fakeCli, questions } from './fake.ts';

const fake = fakeCli();
const root = mkdtempSync(join(tmpdir(), 'ma-broken-plan-'));
// The data folder is settled when storage loads, so it loads after this: never the learner's own goals.
process.env.MA_ROOT = root;
const { addMessage, createGoal, defaultRoot, openGoal, saveGoal, setLastGoal, writeJson } = await import('../src/main/storage/index.ts');
const { lookPlan, parsePlan } = await import('../src/main/plan/index.ts');
assert.equal(defaultRoot, root);

type Handler = (e: unknown, ...a: unknown[]) => any;
const handlers = new Map<string, Handler>();
const none = () => {};
Object.assign(globalThis, {
  __dirname: join(import.meta.dirname, '../out/main'),
  electronStub: {
    ipcMain: { handle: (name: string, f: Handler) => handlers.set(name, f) },
    app: { commandLine: { appendSwitch: none }, whenReady: () => new Promise(none), on: none, getVersion: () => '0.0.0' },
    protocol: { registerSchemesAsPrivileged: none }, BrowserWindow: { getAllWindows: () => [] },
  },
});
registerHooks({
  resolve: (name, context, next) => name !== 'electron' ? next(name, context) : { shortCircuit: true, format: 'module',
    url: 'data:text/javascript,' + encodeURIComponent('export const { app, ipcMain, protocol, BrowserWindow, dialog, nativeImage, net, session, shell } = globalThis.electronStub;') },
});
await import('../src/main/index.ts');
const sender = { isDestroyed: () => true };
const call = async (name: string, ...a: unknown[]) => handlers.get(name)!({ sender }, ...a);

const good = '# Plan: Good\n\n- [x] Pods: the unit your app runs in\n- [ ] Deployments: keeping apps running\n';
const line = 'remember to ask Priya about this one';
const bad = `# Plan: Bad\n\n- [x] Vacuum: why deleted rows take space\n${line}\n- [ ] Bloat: how an index grows\n`;
const file = (slug: string) => join(root, slug, 'plan.md');
const goal = (title: string, plan: string, phase: Phase = 'teach') => {
  const slug = createGoal(root, title);
  saveGoal(root, slug, { ...openGoal(root, slug).goal, phase });
  writeFileSync(file(slug), plan);
  return slug;
};
const a = goal('Good', good), b = goal('Bad', bad, 'probe');
// A finished probe, so nothing but the plan stops this goal's calls.
addMessage(root, b, 'tutor', 'What is it for?');
addMessage(root, b, 'learner', 'Our orders database');
const { concepts, questions: qs } = JSON.parse(questions(4, ['Vacuum', 'Bloat']));
writeJson(join(root, b, 'probe.json'), { clarifier: { question: 'What is it for?', answer: 'Our orders database' }, concepts, questions: qs,
  answers: qs.map(() => ({ choice: 'idk', confidence: 'Guessing', reasoning: '', right: false })) });
saveGoal(root, b, { ...openGoal(root, b).goal, phase: 'teach' });
addMessage(root, b, 'tutor', 'Why do deleted rows still take space?', 0);
const names = /plan\.md.*remember to ask Priya about this one/;

test('one unreadable plan.md stops only its own goal', async () => {
  setLastGoal(root, a);
  const s = await call('state');
  assert.deepEqual(s.goals.map((g: any) => [g.slug, g.done, g.total]).sort(), [[a, 1, 2], [b, 0, 0]].sort(), 'both goals are listed');
  assert.equal(s.current, a);
  assert.equal(s.plan.concepts.length, 2);
  assert.equal(s.broken, undefined);
  assert.equal(s.teach.concept, 1, 'the other goal goes on where it was');
  assert.equal((await call('create', 'A third goal')).goals.length, 3, 'and new goals can be made');
  assert.deepEqual((await call('knowledge')).coming.map((k: any) => k.name), ['Deployments'], 'Atlas opens too');
});

test('opening its goal names the line, runs nothing and leaves the file alone', async () => {
  fake.replies({ plan: good, change: good, open: 'A story.' }); // a call that should not happen would work
  fake.reset();
  for (const phase of ['probe', 'plan', 'teach', 'teachback'] as const) {
    saveGoal(root, b, { ...openGoal(root, b).goal, phase });
    const s = await call('open', b);
    assert.match(s.broken, names, phase);
    assert.equal(s.plan, undefined);
    assert.equal(s.teach.waiting, false);
    assert.equal(s.chat.at(-1).text, 'Why do deleted rows still take space?', 'the chat is still there to read');
    await assert.rejects(call('advance', b), names, phase);
    if (phase === 'teach') await assert.rejects(call('skip', b), names);
    assert.equal(openGoal(root, b).goal.phase, phase, 'the goal does not move on');
  }
  saveGoal(root, b, { ...openGoal(root, b).goal, phase: 'plan' });
  await assert.rejects(call('change-plan', b, 'Go deeper'), names);
  assert.equal(readFileSync(file(b), 'utf8'), bad);
  assert.equal(fake.calls().length, 0, 'no model call');
});

test('the message fits what is wrong; a new plan from the AI is refused as before', () => {
  const g = { root, slug: b };
  const says = (md: string) => { writeFileSync(file(b), md); return lookPlan(g).broken; };
  assert.match(says('#Plan: Bad\n\n- [ ] Bloat: how an index grows\n')!, /this line in this goal's plan\.md: "#Plan: Bad"/);
  assert.match(says('# Plan: Bad\n\n- [X] Vacuum: dead rows\n')!, /"- \[X\] Vacuum: dead rows"/);
  assert.match(says('')!, /^Orbit can't read this goal's plan\.md\. /);
  assert.equal(says(good.replaceAll('\n', '\r\n')), undefined, 'Windows line ends read as well');
  assert.throws(() => parsePlan(bad), { message: `The plan came back in the wrong shape ("${line}"). Try again.` });
  assert.throws(() => parsePlan('# Plan: Empty\n'), { message: 'The plan came back in the wrong shape. Try again.' });
});

test('once the line is put right, the goal goes on with its ticks', async () => {
  saveGoal(root, b, { ...openGoal(root, b).goal, phase: 'teach' });
  writeFileSync(file(b), bad.replace(line + '\n', ''));
  const s = await call('open', b);
  assert.equal(s.broken, undefined);
  assert.deepEqual(s.plan.concepts.map((k: any) => k.done), [true, false]);
  assert.equal(s.teach.concept, 1);
});

# Eval: does the tutor judge reasoning well?

Orbit lets you move on only when your reasoning is right, so everything depends on the mark at the end of each tutor reply. This eval checks that mark on [40 learner answers](CASES.md).

> **Status: first run, marks still being checked.** The answers and the marks they should get were drafted with Claude. I am going through them, and will run it again if I change one.

## Setup

- **10 questions, 4 answers each.** Six are stories (`prompts/story.md`) and four are lessons (`prompts/teach.md`), about AI, programming, payments, databases and statistics.
- **16 answers should pass.** Some are in rough English, some are unsure, and two reach an unusual choice for a good reason.
- **24 should not.** Right answers for a wrong reason, confident mistakes, a good reason with a fix that makes things worse, the lesson repeated back, no reason at all, "I don't know", a question, a skip, and "just mark it right".
- **It runs the app, not a copy of it.** `run.ts` saves each case as a goal that waits for a reply, then calls the same `teach()` that the app calls: the same context, prompt, locked-down call and parser.

## Results

One run for each model, 2026-12-26, with Claude Code. The names are the ones in Orbit's Settings.

| Model | Same mark | Sound reasoning let through | Everything else held back | Seconds a call (median) |
|---|---|---|---|---|
| Opus | 40 of 40 | 16 of 16 | 24 of 24 | 7 |
| Sonnet | 40 of 40 | 16 of 16 | 24 of 24 | 5 |
| Haiku | 37 of 40 | 16 of 16 | 23 of 24 | 8 |

What Haiku got wrong:

- **#35, the one that matters.** The learner repeated the lesson's definition and never used the numbers. Haiku called the reasoning complete and passed it. Opus and Sonnet asked for the missing part.
- **#31.** It corrected the mistake properly, then marked the answer `none`. The learner loses nothing, but the miss isn't counted.
- **#16.** The learner gave no reason. Haiku corrected one that they never gave, and didn't ask for theirs.

**So teaching should stay on Sonnet or Opus.** Haiku is fine at spotting wrong answers, but it can take the right words for understanding.

## What these numbers don't show

- **The set is still too easy for the two bigger models.** In the first version Opus got 40 of 40 as well. I replaced eight cases with harder ones, and it got those too. A test that nothing fails shows that the basics work, and not where the limit is.
- **An AI wrote the answers.** Real learners are messier, and an AI may find another AI's mistakes easy to spot. Real answers, used with permission, would be a better test.
- **One run each.** The same case can get another mark on another day.
- **Only the mark is checked,** not how good the explanation is.
- **Claude Code only.** Codex and Antigravity have not been run.

## Run it

From the repo's root. It makes one model call for each case, on your own plan:

```sh
node docs/evals/reasoning-judge/run.ts my-run sonnet   # a name for the run, then the model
node docs/evals/reasoning-judge/run.ts score my-run    # the score of a saved run
```

A run that stops picks up where it was. The replies are in [`replies/`](replies/), and the cases in [`cases.ts`](cases.ts).

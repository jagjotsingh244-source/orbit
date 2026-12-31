<p align="center"><img src="build/icon.png" width="96" alt="Orbit icon: a moon in a drop of liquid glass, on a black tile"></p>

# Orbit

A desktop app that teaches you any topic properly, through the coding agent you already have. It finds where your understanding stops, plans a path from there to your goal, and teaches one concept at a time through your own reasoning, with your own files as the examples. Then TeachBack turns it around: you teach it all to a curious beginner, who asks why until your reasoning holds. Everything you learn joins your Atlas, a map of what you know and where each goal can go next.

It runs on Claude Code, Codex or Antigravity, on macOS and Windows. There's no account, no API key and no Orbit server, and your goals, plans and chats stay in plain files on your computer.

**Read next:** [How it works](#how-it-works) · [Install](#install) · [ARCHITECTURE.md](ARCHITECTURE.md): how it is built, and why · [The tour](docs/TOUR.md): every step on video, with all its rules · [Clickable map](https://jagjotsingh244-source.github.io/orbit/floorplan/)

## Why I built it

Chatbot answers didn't stick with me. I understood an answer when I read it, and couldn't explain it a day later. I also didn't know where to start: a course begins at chapter one, whatever you already know. I wanted something that finds the gaps first, teaches from my own files, and doesn't let me move on until I can say **why**.

So Orbit works differently from asking a chatbot:

| Asking a chatbot | Orbit |
|---|---|
| Starts from your question | Starts from what you already know, and leaves that out |
| Explains, and you nod | Asks you to predict and choose, and checks your reasoning |
| A right answer is right | A right answer for a wrong reason is corrected |
| Each chat starts over | One plan per goal, and it always knows where you are |
| You decide when you're done | You're done when you can teach it to a beginner |

## How it works

Every learning goal is one chat in the sidebar. A ring round its colour shows how much of the plan you've learned. Each goal moves through four steps: the probe finds where you are, the plan maps the path, teaching takes you one concept at a time, and TeachBack has you teach it all back. Atlas sits beside them, across all your goals.

You start by typing a goal, such as "Understand Kubernetes for my new job". You can add your own files: PDFs, notes, code, transcripts, and photos of handwritten pages.

<a href="docs/diagrams/learners-path-light.png">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/learners-path-dark.png">
  <img alt="One goal from start to finish: probe, plan, then a story and a lesson for every concept, then TeachBack and a report. A right answer with a wrong reason leads to another try" src="docs/diagrams/learners-path-light.png" width="860">
</picture>
</a>

The loop through **Another try** is the heart of it: you stay there until your reasoning is right, not only your answer.

### 1. Probe: finding where you are

![Probe question 3 of 13, about what attention does when the model links "it" to "animal": the learner picks an option, chooses Fairly sure, types a reason, and the card shows Right before question 4](docs/screenshots/probe.webp)

First Orbit asks one question back, about what you want to be able to do. It never asks "how much do you know?", because the next step measures that.

Then come 5 to 10 multiple-choice questions, or up to 15 for a big goal. Each one tests a single concept in a small real situation ("Your app restarts after a crash. What happens to…?"), and the wrong options are mistakes that real learners make. For each question you also say **how sure you are** and **why** you chose it. If you don't know, there's a button for that.

Those two extras matter most. On a multiple-choice sheet, a lucky guess and real understanding look the same. They look different once you've said how sure you were and why.

The probe only measures. It shows right or wrong and moves on, because teaching in the middle of a test would spoil what it measures.

### 2. Plan: the path to your goal

![The plan arrives after the last probe question: 9 concepts to learn and 6 already known, laid out under the goal with each concept below the ones it builds on, ending at Start learning](docs/screenshots/plan.webp)

Orbit turns your answers into a plan: the concepts between you and your goal, each one placed after the concepts it builds on.

- **What you already know is left out.** That takes a right answer, being fairly or fully sure, and a reason that shows you understand. If one of the three is missing, the concept stays.
- **Every decision comes with its reason.** The plan says why each concept is there ("you picked the right answer but were unsure"), what was left out and what you showed for it, why the order is what it is, and how deep it will go.
- **It covers the whole goal, not only your files.** Files add to a plan, they never limit it. If one of them shows what's expected, such as a syllabus or past exam questions, the plan follows it.
- **You can change it.** Before you start, type what you want: "drop the history", "go deeper on the maths", "add Helm charts".

The plan is a checklist that you can open and read, and its ticked boxes are the only record of your progress:

```markdown
# Plan: Understand Kubernetes for my new job

Depth: working understanding, enough to deploy and debug your team's apps

- [ ] Images: how your app is packed so a cluster can run it
- [ ] Pods: the smallest thing Kubernetes runs, and what it restarts (pages: k8s-onboarding.pdf 3–5) (builds on: Images)

## Left out

- Containers: you were certain, and explained why an app runs the same everywhere

## Why

- Images: you picked the right answer but were unsure, so it gets a proper lesson.
- Pods: you thought a crashed pod stays down; it is restarted, and that changes how you debug.
```

### 3. Teaching: one story, then the lesson

Every concept is taught twice: first its logic in everyday life, then the real subject. Most confusion isn't about vocabulary. It's a wrong picture of how something works, and technical words hide a wrong picture very well. So the logic is checked before any technical word appears.

**First, a story.**

![A teaching story under the concept "Why some text needs more tokens": a print shop has whole-word stamps for common words but single letters for an order code, so the shorter label costs three times more. The learner marks the answer Fairly sure, types why, and the tutor confirms it](docs/screenshots/teach-story.webp)

The tutor tells a short everyday story whose outcome depends on the concept, without naming it. If the probe showed that you have a mistaken idea, the story is aimed at the place where that idea breaks. Then it asks what you think will happen, what you would choose, and why.

Your **reasoning** is judged, not your answer:

- **Sound reasoning:** a line or two confirming it in your own words, and the lesson opens.
- **A wrong reason, even behind a right answer:** it says what was right in your thinking, fixes each wrong step, and asks something new. That is a twist on the same story, or after every second miss a completely new one.
- **"I don't know":** a gentle hint, and the same question again.

Here is what that looks like. The concept is why some text costs an AI model more than other text, and the story is about a print shop.

> **Orbit:** Meera charges for every press of a stamp. For common words like "thank", "you" and "order" she has ready-made stamps, so a whole word is one press. For anything unusual she has only single-letter stamps. Ravi wants a label that says "thank you for your order". Asha wants one that says "XK7QP94ZTLB", less than half as long. Whose label will cost more? If you were Asha and wanted to pay less, what would you change, and why?
>
> **You** (fairly sure)**:** Asha's costs more, because capital letters and numbers use more ink than small letters. I'd write the code in small letters.
>
> **Orbit:** You're right that Asha's label costs more, even though it is much shorter. The reason is different, though. Meera charges for each press of a stamp, so a big "X" and a small "x" cost the same: one press each. When something is built from ready-made pieces, the cost depends on how many pieces it takes, not on how long it looks. […] Now suppose Meera also buys ready-made stamps for common parts of words, such as "un", "help", "ful" and "ing". […]

Orbit's answer is a real one, shortened. A quiz would have marked this answer right and moved on.

**Then, the lesson.**

![The tutor writes a lesson on embeddings with latitude and longitude, then draws a pretend map of meaning where the customer's "send them back and get my money" lands next to the refund policy](docs/screenshots/teach-diagram.webp)

The lesson names the concept and starts from your own words in the story: "the queue at the counter is what engineers call a buffer…". Then it teaches the concept properly. It explains every term before it uses it, takes one step at a time, and quotes your own files with the page.

It draws when a picture helps: a diagram, a chart, a real image from the web, a figure cut out of your own PDF, or a small interactive that you can play with. Formulas are shown as real formulas. A concept with separate technical pieces is taught in parts, at most four, and the screen shows which part you're on.

Each lesson ends with one question about a situation that you haven't seen. It's never "What is…?". If your reasoning misses a step, that part is explained again from a different angle, with a new question. Later lessons can also bring back an earlier concept, most likely one that you were unsure of.

You can always steer **how** you're taught ("use cricket examples", "shorter, please"), and Orbit remembers it for that goal. You can't talk it into marking an answer right. If you want to move on, **Skip concept** does that openly, and the plan says so.

### Side questions: ask about any message

![Under the lesson, Ask about this opens a side window on the right. The learner asks what "meaning space" means, the answer streams in using the lesson's own map example, then they ask why it needs hundreds of numbers, and close the window](docs/screenshots/side-question.webp)

Sometimes one word in a lesson stops you. Asking about it in the lesson's chat would count as your answer and pull the lesson off course. So there's a small **Ask about this** button under each of Orbit's messages in the plan, the stories and the lessons. It opens a floating window about that one message, with its own small chat, and you can drag it anywhere.

Nothing you ask there touches the lesson, your plan or your progress. It also won't give away the answer to the question you're working on. The button isn't there in the probe or in TeachBack, because those test you.

### 4. TeachBack: now you teach

![TeachBack starts: five rounds, nothing about what is in them. Start round 1 brings Sam, a curious beginner, who asks why the bot asked for an order number again. The learner's first explanation gets a hint, they explain again, and Sam asks the next why](docs/screenshots/teachback.webp)

Teaching checks each concept alone. TeachBack checks whether you can explain them together, to someone who knows nothing about them.

You teach one **curious beginner** who fits your goal: a new teammate, a friend or a customer. Each round starts from a real situation, and they ask what a beginner asks: "Why is that?", "How does that happen?", "What if…?". A right answer without a reason isn't enough for them.

Where your reasoning has a gap, they don't give you the answer. They get confused in a helpful way ("Wait, but if it only sees what's sent, how could it remember anything?") and you explain again. Each hint goes a little further than the last, until your reasoning is right or you choose **Skip it**. You see how many rounds there are and nothing about what's in them, so the start gives nothing away.

At the end you get a report: **Goal reached**, **Almost there** or **Not yet**, with what you can now explain, where you needed hints, and what to go back to. The verdict is counted by code from what you explained and what you skipped. It isn't the model being kind.

### 5. Atlas: everything you know

![Atlas: four goals as galaxies on a starry sky. Opening How LLMs work shows its next concept and its subjects as planets, and opening a planet lists what you know there and what comes next](docs/screenshots/atlas.webp)

Atlas looks across all your goals. Each goal is a galaxy whose stars are the concepts you learned, and goals that share ideas sit close together. Open a goal and its subjects circle it as planets. Open a planet and you see what you know there, and a few **next** concepts one step past your goal.

Each idea keeps a note: what it says, how you explained it **in your words**, what you **thought at first** and then corrected, and the lesson where you learned it. You can test yourself on a next concept, mark it as known, or remove it.

Atlas changes only when you press **Update**, because that uses your subscription and you should choose when. Its look is a first version, and a new design is coming.

## Your files, your subscription, your privacy

**Your files are read by the app, not by the model.** Orbit extracts the text on your computer and gives each step only the passages it needs, with their page. Scanned pages, handwriting and diagrams are read once as pictures through your own coding agent. Antigravity can't look at pictures, so with it Orbit uses the text only, and says so.

**It uses the subscription you already have.** Every reply is one run of Claude Code, Codex or Antigravity. In **Settings** you pick which one, its model and how hard it thinks. Light jobs, such as outlining a concept, run on a lighter model so they cost less. High and Max thinking use much more of your plan.

**Your data stays with you.** The only things that leave your computer are the prompts your coding agent sends to its own provider, the topic words or pages it looks up for a lesson, and a check with GitHub for a new version. Orbit has no server, no account and no tracking. Everything is in `Documents/Orbit`, one folder per goal, as files that you can open, copy or delete.

## How it is built

The short version: **code runs the app, and the model is asked for judgment.** The code reads the goal's files, works out which step comes next, builds exactly what the model may see, and makes one call. The model writes and judges. It never decides where you are, when a concept is finished, or what the verdict is.

**[Open the clickable map](https://jagjotsingh244-source.github.io/orbit/floorplan/)** in your browser, with nothing to install. It is drawn from the code and reads from left to right, from a goal you type to a map of all you have learned. Click a card to read about it, double-click it to look inside, or press **Flows** to follow one learner step by step.

- [ARCHITECTURE.md](ARCHITECTURE.md): the diagrams, the main decisions and their trade-offs, what happens when something breaks, the known limits, and what I would change for a real rollout.
- [The map](docs/map/README.md): the same three diagrams in a clickable version, with a card for every part.
- [`prompts/`](prompts): every prompt as a readable file. What you read there is what the model gets.
- [SPEC.md](SPEC.md): the requirements. [docs/DESIGN.md](docs/DESIGN.md) and [docs/ATLAS.md](docs/ATLAS.md): the design.

## Install

Paste this into Claude Code, Codex or Antigravity:

```text
Install Orbit by following https://raw.githubusercontent.com/jagjotsingh244-source/orbit/v0.11.1/INSTALL.md
```

The agent shows you the steps in plain text and asks before it runs anything. It downloads the release for macOS or Windows, checks its SHA-256, installs the app for your user only and connects it to the CLI you pasted the link into. [INSTALL.md](INSTALL.md) is short enough to read first.

The app isn't code-signed yet, so the install clears the "downloaded from the internet" mark that would otherwise make macOS or Windows block it, and asks you first. Linux isn't supported in this release.

### Updates

From 0.11.0, Orbit checks for a new version when it opens and every 12 hours while it's open. It asks GitHub for the latest release, and sends nothing about you or your goals. When a newer version is out, a pop-up names it with **Update** and **Cancel**. Update downloads the zip for your system, checks its SHA-256 against the one in the release notes, unpacks it, and once Orbit quits, a small script puts the new copy where the old one was, clears the "downloaded from the internet" mark as the install does, and opens it. The old copy goes to a temporary folder, and your goals and Atlas in `Documents/Orbit` aren't touched. Cancel closes the pop-up until Orbit next opens. It can't update while a reply is being written. Versions before 0.11.0 have no update check: update them once by pasting the install line again ([`src/main/update/index.ts`](src/main/update/index.ts)).

## Develop

```sh
npm install
npm run dev        # run the app
npm test           # all tests, no model calls
npm run typecheck
npm run release    # macOS only: build both zips into dist/ and write their SHA-256 into INSTALL.md
```

`MA_ROOT=/some/folder npm run dev` runs the app on another data folder, so you can try it without touching your own goals. `node scripts/icon.mjs` rebuilds the app icons from `build/icon.svg`.

To publish a release from GitHub, write `docs/releases/v<version>.md` (its `{{mac}}` and `{{win}}` become the SHA-256), commit it to `main`, and run **Actions › Release › Run workflow** with the version: a GitHub macOS runner builds both zips with `npm run release`, commits the version and hashes to `main`, tags `v<version>` and publishes the release.

To publish a release by hand, set the version with `npm version <version> --no-git-tag-version`, run `npm run release`, commit `package.json`, `package-lock.json`, `INSTALL.md` and `README.md`, tag `v<version>`, push the tag and upload `dist/*.zip` to that GitHub release.

## Stack

Electron, React 19 and TypeScript. Mermaid for diagrams, KaTeX for formulas, unpdf for PDFs; Atlas is drawn on a canvas by its own small particle engine. Tests use Node's built-in runner. Nothing else.

## License

[MIT](LICENSE)

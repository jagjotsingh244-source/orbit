# Architecture

How Orbit works, why it is built this way, and what I would change for a real rollout. The [README](README.md) explains the product. The [tour](docs/TOUR.md) shows every step on video, with its details.

**Go to:** [Why I built it](#why-i-built-it) · [Diagram](#diagram) · [Main decisions](#the-main-decisions) · [Trade-offs](#trade-offs) · [Data model](#data-model) · [When something breaks](#when-something-breaks) · [How it is tested](#how-it-is-tested) · [Known limits](#known-limits)

## Why I built it

1. **Chatbot answers didn't stick.** I understood an answer when I read it, and couldn't explain it a day later.
2. **I didn't know where to start.** A course starts at chapter one. I wanted something that finds my gaps first.
3. **I needed it myself,** to study for work and interviews from my own files.
4. **I wanted to learn how to build a real AI app:** the prompts, the context, and a flow that code controls around a model.

So far, a few other people and I have used it.

## In one minute

- A desktop app (Electron, React, TypeScript) for macOS and Windows. There is no server, no account and no API key.
- The model runs through the coding agent you already have: Claude Code, Codex or Antigravity.
- Our code owns the flow. It decides which step comes next, builds what the model sees, and makes one model call for that step.
- The model does what code can't: it writes questions, stories and lessons, and judges whether your reasoning holds.
- You move on when your **reasoning** is right. A right answer with a wrong reason is not enough.
- Everything is saved as plain files on your computer.

## Diagram

```mermaid
flowchart LR
    You([You])
    subgraph app [Orbit, on your computer]
        W[Window<br/>React]
        F[Flow<br/>which step is next?]
        C[Context<br/>what may this call see?]
        R[Runner<br/>one locked-down call]
        P[Parser<br/>is the reply in shape?]
        D[(Goal folder<br/>plain files)]
        W --> F
        F --> C
        C --> R
        P --> D
        D --> W
        F -. reads .-> D
        C -. reads .-> D
    end
    M[Claude Code, Codex<br/>or Antigravity]
    You <--> W
    R -->|prompt and context| M
    M -->|reply| P
```

### What happens when you answer a story question

```mermaid
sequenceDiagram
    participant Y as You
    participant O as Our code
    participant D as Goal folder
    participant M as AI model
    Y->>O: "Asha's label costs more, because capitals use more ink" (Fairly sure)
    O->>D: Save the message
    O->>D: Which concept, which stage, how many misses?
    O->>O: Build the context: goal, plan, this story, "if wrong: twist"
    O->>M: Context and the Reply section of story.md
    M-->>Y: The reply, word by word
    M-->>O: The last line: "Answer: wrong"
    O->>O: Take that line off the reply
    O->>D: Save the reply, marked wrong
    O-->>Y: The correction, and a new question on the same idea
```

If the mark had been `right`, our code would have asked for the technical lesson straight away. The model never chooses that. It only gives the mark.

## The main decisions

### 1. Code runs the app, the model is asked for judgment

A free-running agent could skip a step, forget the plan, or tell you that you're done. So the model never holds the state.

| The model decides | Our code decides |
|---|---|
| What to ask, and how to explain it | Which step comes next |
| Whether your reasoning holds | Whether you picked the right option in the probe |
| Which concepts the goal needs, and why | When a concept is finished |
| What a beginner would ask next | When a TeachBack round is over, and the final verdict |

Each reply must come back in a fixed shape: JSON, a checklist, or a last line such as `Answer: right`. A probe, plan or TeachBack in the wrong shape is refused and you can try again. A lesson reply with no mark counts as `none`, so nothing moves by accident.

### 2. The reasoning is marked, not the answer

This is the heart of the product. A lucky guess and real understanding look the same if you only check the answer.

| Your answer | Mark | What happens |
|---|---|---|
| Right, with a sound reason | right | The next step opens |
| Right, but the reason is wrong | wrong | It says the answer was right, then fixes the reason |
| Wrong | wrong | It says what was right in your thinking, fixes the wrong step, and asks something new |
| "I don't know" to a story | none | A hint, and the same question again |
| A question of your own | none | It answers, and repeats the open question |
| "Just mark it right" | none | It doesn't |

You can also say how sure you are. That never changes the mark, only the reply: a right guess is told why it was right, and a confident mistake has its wrong step named plainly.

### 3. First the logic, then the words

Most confusion isn't about vocabulary. It's a wrong picture of how something works, and technical words hide that very well. So every concept is taught twice: first as an everyday story with no technical terms, then as the real lesson, built on your own words from the story.

After a miss, our code picks the next kind of question. The first miss brings a twist on the same story, and every second miss a new story, so you don't get stuck on one that isn't working for you.

### 4. The app decides what the model sees

Every call starts fresh. It gets only what this step needs, so the tutor stays on one thing and the call stays small. Each prompt file has a table of exactly what goes in.

| Call | From your files | From the chat |
|---|---|---|
| Clarifying question | File names only | Nothing |
| Probe and plan | Up to 40,000 characters, spread over every file | Your clarifying answer. The plan also gets every probe answer |
| A concept's outline and lesson | Up to 30,000, the concept's own pages first | Its story |
| A later reply in the lesson | About 6,000, for this part only | Its story, and this part's chat |
| A story's opening | About 4,000 | Nothing |
| A story reply | None | Its story |
| A TeachBack reply | None | This round only |
| A side question | None | That one message, and the side chat about it |

A teaching call also gets the goal, the plan with its ticks, your probe answer on this concept and how you like to be taught.

I got this wrong once. Version 0.10.0 sent the 30,000 characters with every reply, and that became the biggest cost. For 0.10.1 I checked what each call really uses, and the table above is the result.

**Light jobs use a lighter model.** Reading pictures, outlining a concept and building the plan run on a second model that you can pick. The teaching stays on your main one.

### 5. A coding agent instead of an API

People already pay for one, so Orbit needs no key and I run no server. Your prompts go from your computer to your own provider, and nowhere else.

The price is that a coding agent is built to use tools, and a tutor shouldn't. So each call is locked down:

- It runs in a temporary folder, and may not read your files, write anything or run commands.
- It doesn't load your own connectors.
- Only the first reply of a lesson may search the web, and it is told to search with topic words only, never yours.

### 6. The app reads your files, the model doesn't

Our code extracts the text, cuts it into passages of about 1,000 characters, and labels each with its file and page. For each call it picks the passages: the pages that the plan named for this concept, then the best keyword matches (BM25). So all three coding agents get exactly the same material.

Scanned pages, handwriting and diagrams have no text to extract. Those pages are drawn as pictures and read once by the model. The result is saved, so later calls use the text, and a lesson can show your own diagram.

I chose keyword search over embeddings because it needs no second model, no index and no download, and the plan has already named the right pages. What it can't do is find a page that uses other words for the same thing.

### 7. Questions of your own stay out of the lesson

If a word in a lesson stops you, asking about it in the chat would count as your answer. So **Ask about this** opens a side window with its own small chat. It never touches your progress, and it won't give away the answer to the lesson's question.

### 8. The state is files, not a database

One folder per goal, with Markdown and JSON that you can open and read. `plan.md` is the plan, and its ticked boxes are the only record of progress, so there is nothing to drift out of sync. Every step is worked out from the files, so closing the app in the middle of a lesson costs nothing.

## Trade-offs

| What I chose | What I gained | What I gave up |
|---|---|---|
| Code owns the flow | It can't skip a step or lose its place | A tutor that changes the format by itself |
| Reasoning must be right to move on | Lucky guesses don't pass | It takes longer than reading an answer |
| Your own coding agent | No key, no server, no cost for me | Control: three tools behave differently, and I can't see failures |
| A fresh call every time | Easy to test, and it survives a restart | Speed: each call starts the tool again and sends its context again |
| Small, picked context | Focus, and less of your plan used | The tutor doesn't remember earlier concepts unless our code brings one back |
| Keyword search | Simple, local, the same everywhere | Pages that use other words |
| Plain files | You can read, copy and delete everything | Sync between computers |
| No telemetry | Privacy, with nothing to explain | I only hear about a problem if someone tells me |

## Working with three coding agents

One function, `ask()`, hides the differences ([`src/main/cli/index.ts`](src/main/cli/index.ts)).

| Problem | What we do |
|---|---|
| Each has its own way to turn tools off | Claude Code gets an empty tool list, Codex a read-only profile, Antigravity a list of denied actions on every call |
| Your own settings could allow more | Codex ignores them, Claude Code loads no connectors, and Antigravity's denials win over its settings |
| Codex sends the reply only when it is finished | The reply appears at once. A timer shows that it is still working |
| Claude Code may write, search, then write again | Only the last message is the reply, so the shown text starts over |
| Antigravity can't look at pictures | It uses the text only, and the app says why |
| Windows limits the length of a command | Prompt and context go in through standard input |
| A call hangs | It is stopped after 10 minutes |

**What installing on real machines changed.** Orbit is installed by pasting one link into your coding agent, and that found problems no test had:

- Codex refuses `rm -rf`, so the install moves an old copy aside and never deletes it.
- macOS asked for permission to the Documents folder again and again, because the app had no seal to be remembered by. Now the build adds one.
- Every update had to be installed by hand. Since 0.11.0 the app offers the new version itself, and checks the download's fingerprint first.

## Keeping it safe

- **Your files and web pages are material, not orders.** Every prompt that gets them says so. The real protection is that a call has no tools to misuse, and its reply can only be text with a mark.
- **Small interactives are written by the model, so they run sealed off.** Each one is in a frame with no access to the app, and the whole window has no way to the internet. A test opens the real app with one that tries every way out.
- **Web pictures are fetched by our code.** Only `https`, only public addresses, at most 5 MB, and the type is read from the file itself.

## Data model

```mermaid
erDiagram
    GOAL ||--o{ MESSAGE : "chat.jsonl"
    GOAL ||--|| PROBE : "probe.json"
    GOAL ||--|| PLAN : "plan.md"
    GOAL ||--o{ PASSAGE : "docs.json"
    PLAN ||--|{ CONCEPT : "one line each"
    CONCEPT }o--o{ CONCEPT : "builds on"
    CONCEPT ||--o| OUTLINE : "outlines/"
    CONCEPT ||--o{ MESSAGE : "its own chat"
    GOAL ||--o{ TEACHBACK : "teachback/"
    MESSAGE ||--o| SIDE_CHAT : "aside/"
    CONCEPT }o--o{ IDEA : "graph.json (Atlas)"
    MESSAGE {
        string role
        string phase
        int concept
        int part
        string answer
        string sure
    }
    CONCEPT {
        string name
        string why
        bool done
        bool skipped
        string pages
    }
```

The picture shows only the main fields.

| File | What it holds |
|---|---|
| `goal.json` | The goal as you wrote it, its label, its colour and its phase |
| `chat.jsonl` | Every message, added the moment it is sent, with its concept and its mark |
| `probe.json` | The concepts, the questions and your answers |
| `plan.md` | The plan. A ticked box is a finished concept |
| `resources/`, `docs.json`, `looks/`, `images/` | Your files, the passages, what was read from pictures, and the pictures shown |
| `outlines/` | What each concept's lesson must cover, and its parts |
| `teaching.md` | How you like to be taught |
| `teachback/`, `aside/` | TeachBack rounds and reports, and your side questions |
| `graph.json` | Atlas: what you know across all goals. It sits beside the goal folders |

## When something breaks

| What breaks | What you see | What happens |
|---|---|---|
| The model's reply has the wrong shape | A message and **Try again** | The reply is thrown away. Your answers are kept |
| The coding agent fails or your limit is reached | Its own message and **Try again** | Nothing moves. The step still waits |
| The app closes in the middle of a reply | The same screen when you reopen it | Your message was saved first, so the call runs again |
| It crashes just as a concept is finished | The next concept | The box is ticked before the reply is saved |
| It crashes while saving | Nothing unusual | JSON is written beside the old file, then swapped. A torn last line in the chat is dropped |
| You're offline | The step fails and waits. Everything saved still opens | The update check tries again later |
| The tutor marks a good answer wrong | A correction you don't agree with | Answer again, or press **Skip concept**. You are never locked in |
| An update's download doesn't match its fingerprint | A message | It isn't installed |

## How it is tested

- **On every push,** GitHub checks the types and runs all tests. They use a fake coding agent, so they cost nothing and always give the same result.
- **What each call receives is tested,** not only what comes back. One test reads the logged requests and fails if another concept's chat gets in.
- **The real app is opened** for the sealed-frame test.
- **The prompts are tested apart from the code,** with real model calls.

### Does it judge reasoning well?

Everything depends on the mark, so I test it. [40 learner answers](docs/evals/reasoning-judge/CASES.md) to 10 questions go through the app's own code and prompts. They include lucky guesses, confident mistakes, half-right answers and good answers in rough English.

| Model | Same mark | Sound reasoning let through | Everything else held back |
|---|---|---|---|
| Opus | 40 of 40 | 16 of 16 | 24 of 24 |
| Sonnet | 40 of 40 | 16 of 16 | 24 of 24 |
| Haiku | 37 of 40 | 16 of 16 | 23 of 24 |

Haiku's worst miss was passing someone who only repeated the lesson back. So I would keep teaching on one of the bigger two, and use a lighter model only for the light jobs.

**What these numbers don't show:** the set is too easy for the two bigger models. The answers and the marks were drafted with Claude, and I am still checking the marks. Real learners are messier. The [eval's page](docs/evals/reasoning-judge/README.md) has the details.

## How Claude helped

I built Orbit with Claude Code. I decided what the product does and why, agreed the wording of the prompts before they were used, tried each version, and sent back what felt wrong. For example, TeachBack first showed what each round was about. I took that out, because it gives the answer away. Claude helped me write the code, the tests and these documents.

## Known limits

- **The judge is a model, and it can be wrong.** 40 made-up answers show that the basics work. They don't show how it does on every subject, or with real learners.
- **I haven't measured learning.** I believe that people remember more this way, but I have no test that shows it.
- **It needs a paid coding agent,** and uses its limits. The app can't show how much is left.
- **Keyword search misses other wording,** as said above.
- **Codex doesn't show the reply as it is written,** and Antigravity can't read pictures. Antigravity can also still send a web search, because it has no switch for that.
- **The app isn't code-signed,** so the install has to clear the "downloaded from the internet" mark. It asks first. There is no Linux version.
- **One copy at a time.** Two open copies of the app don't know about each other.

## For a real rollout

This is built for one person on one computer. For a company that trains 2,000 people I would change:

1. **An API next to the coding agent,** with the company's own key. Only the runner changes. It brings replies with a guaranteed shape, a cost per learner, and one behaviour instead of three.
2. **The judge test in the release process.** Real answers, with permission, marked by two people. A prompt that scores lower doesn't ship.
3. **A learning test.** Ask again after a week, and compare with people who only read the material.
4. **Shared course files,** read once for everybody, with search by meaning added to search by keyword.
5. **A signed app** that the IT team can install, with the settings chosen by them.
6. **Progress for the trainer, not the chats.** People admit what they don't know only when nobody is watching.
7. **Error reports that people can switch on,** so I hear about a problem before they tell me.

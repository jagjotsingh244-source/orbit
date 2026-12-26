# Tour of Orbit

Every step on video, with all its rules. The [README](../README.md) is the shorter explanation, and [ARCHITECTURE.md](../ARCHITECTURE.md) has the reasons behind the design.

**Go to:** [1. Probe](#1-probe-finding-where-you-are) · [2. Plan](#2-plan-the-path-to-your-goal) · [3. Teaching](#3-teaching-one-story-then-the-technical-lesson) · [4. TeachBack](#4-teachback) · [5. Atlas](#5-atlas) · [Side questions](#side-questions-ask-about-any-message) · [Your files](#your-files) · [Each call to the coding agent](#each-call-to-the-coding-agent) · [About the videos](#about-the-videos)

## 1. Probe: finding where you are

Prompt: [`prompts/probe.md`](../prompts/probe.md). Code: [`src/main/probe/index.ts`](../src/main/probe/index.ts).

![Probe question 3 of 13, about what attention does when the model links "it" to "animal": the learner picks an option, chooses Fairly sure, types a reason, and the card shows Right before question 4](screenshots/probe.webp)

The probe only measures. It never teaches, because teaching in the middle of a test would contaminate what it measures.

**Call 1, Clarify.** One question back, in one sentence: the question that would most change which concepts are worth checking. It's about what you want to be able to do, where you'll use it, or what you've tried. It is never "how much do you know?", because the next step measures that instead of asking.

**Call 2, Questions.** The model first maps every concept the goal needs, including what your files cover and the foundations you didn't mention (for machine learning: gradient descent, loss functions). Then it writes one multiple-choice question per concept that matters:

- **How many:** 5 to 10, or up to 15 for a big goal. A narrow goal with fewer than 5 concepts has its main ones split into finer parts. A broad goal with more than 15 is probed on its foundations, because someone who doesn't know a foundation won't know what rests on it.
- **What kind:** each question tests one concept through a small real situation ("Your app restarts after a crash. What happens to…?"), not a definition. Four options, exactly one right, and the three wrong ones are mistakes real learners make. No "all of the above", no length clues, and the right letters are spread across A to D.
- **No fixed order.** The questions aren't ordered easy to hard, which would let you read difficulty from position.

The parser accepts only that exact shape: 5 to 15 questions, each tied to a concept on the map, four non-empty options and a valid answer letter.

**Answering.** Each question has "I don't know", a confidence choice (Guessing, Unsure, Fairly sure, Certain) and a one-line reason, which is required unless you chose "I don't know". Choosing "I don't know" folds the confidence and reason away, since neither applies. After **Next** the card shows right or wrong for a moment, then the next question opens by itself. The code marks right or wrong by comparing letters. The window isn't even sent the answer key for a question until you've answered it.

Confidence and reasoning are there because a right answer alone doesn't show understanding. A lucky guess and a real grasp look the same on a multiple-choice sheet. They look different once you say how sure you were and why.

## 2. Plan: the path to your goal

Prompt: [`prompts/plan.md`](../prompts/plan.md). Code: [`src/main/plan/index.ts`](../src/main/plan/index.ts).

![The plan arrives after the last probe question: 9 concepts to learn and 6 already known, laid out under the goal with each concept below the ones it builds on, ending at Start learning](screenshots/plan.webp)

One call turns the probe into a plan. A concept counts as known only when all three hold: your answer was right, you were Fairly sure or Certain, and your reasoning shows you understand why. **A known concept is left out of the plan**, so the path holds only what you still need. A right answer with low confidence stays on the path, and so does one whose reasoning missed a step, or a concept nobody asked about.

**Every decision comes with its reason.** When the plan first appears in the chat, it lists what was left out and what you showed for each, then why the plan is as it is: why each concept is on it, from your probe answer ("you picked the right answer but were unsure"), what was added that the probe didn't ask about, anything split or joined, why the order is what it is, and what set the depth.

The plan includes every concept the goal needs, not just what your files cover: files add to a plan, they never limit it. Each concept is sized for one sitting, placed after the concepts it builds on, and follows the order your files teach in where that doesn't break dependencies. There's no "overview" item at the start and no "the goal" item at the end, because every concept is a part of the goal.

The plan also says **how deep to go**, in one line worked out from your goal, your clarifying answer and your files. When a file shows what's expected, such as an exam syllabus or a course's past questions, the plan follows it and names it. And each concept your files cover says **which pages teach it**, so its lessons start from those pages.

The reply is a Markdown checklist, saved as `plan.md`:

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
- Depth: working level, because you will deploy and debug, not run the cluster.
```

**Those ticked boxes are the only record of progress.** There's no separate progress database to drift out of sync. You can open the file and read where you are.

**You review it before you start.** Orbit asks whether you want to change or remove anything. Type it ("drop the maths history", "go deeper on the maths", "add Helm charts"), and one Change call rewrites the plan by the same rules; you can do that as often as you like until you press **Start learning**.

Under each concept, the window shows in italics what your probe answer showed. That's matched by the code, not the model: a concept is linked to the probe question whose concept shares at least 60% of its key words ([`src/main/words.ts`](../src/main/words.ts)).

A live run found a bug worth mentioning. A concept name with a colon in it, such as "Embeddings: tokens as points in space", was cut at the colon, and the final challenge (now TeachBack) then refused the plan. The parser now checks names against the probe's concept map first. It has a test.

## 3. Teaching: one story, then the technical lesson

Prompts: [`prompts/outline.md`](../prompts/outline.md), [`prompts/story.md`](../prompts/story.md) and [`prompts/teach.md`](../prompts/teach.md). Code: [`src/main/teach/index.ts`](../src/main/teach/index.ts).

Every concept is taught twice over: first its logic in everyday life, then the real subject. I split it this way because most confusion isn't about vocabulary. It's a wrong mental model, and jargon hides a wrong model very well. So the logic is checked before any technical words exist.

The story is only a vehicle. What you come away with is the concept's idea, which holds well beyond the story, so every confirmation and correction states that idea as a general rule in everyday words, corrects your reasoning against it and then shows it in the story. Wrong reasoning is always corrected; the tutor just never argues over story details that don't depend on the idea. Explanations take the room they need: no step is cut short to keep a reply brief.

The plan sizes every concept so its logic fits **one story**. The technical side can still have several pieces, and those are what get split, never the story.

### The outline: what the lesson must cover, and its parts

When a concept starts, one outline call, made at the same time as the story so you wait for only one, reads its pages from your files and does two things:

- **It lists what the lesson must cover**: every definition, formula, step, rule, exception and worked example on those pages, each with its page, plus what the plan's depth needs that the pages leave out, marked `(beyond your files)`.
- **It splits the technical lesson only where the concept holds separate technical pieces.** Most concepts are one part. A concept on finding the right passage, say, covers keyword search with BM25 and vector search with embeddings, so it gets two technical parts, at most four. A concept is never split just to make it smaller.

The concept's one story comes first. Then each part gets its own technical lesson and question, starting from where the part before left off, and the lessons must cover every point on the list. The heading over each lesson says "Concept 8 of 15 · part 2 of 3", chips show the parts done, now and still to come, and the top bar says which part you're on. **Skip concept** still skips the whole concept.

### Stage 1: the story

![A teaching story under the concept "Why some text needs more tokens": a print shop has whole-word stamps for common words but single letters for an order code, so the shorter label costs three times more. The learner marks the answer Fairly sure, types why, and the tutor confirms it](screenshots/teach-story.webp)

The tutor tells an everyday story of about 80 to 120 words whose outcome depends on the concept's logic. It uses no technical terms and doesn't name the concept. If your probe answer showed a mistaken idea, the story is aimed where that idea breaks. Then it asks two things: what do you think will happen, and what would you choose, and why.

Every reply is judged on your **reasoning**, not your answer. A right answer with a wrong or missing reason counts as wrong. Then:

- **Right reasoning:** a line or two confirming it, in your words. The technical lesson opens straight away.
- **Wrong or partly wrong:** what was right first, then each wrong assumption fixed: the idea it misses, step by step why the idea holds, and what that means in the story. Then a new question. The code decides what kind: a **twist** on the same story ("Now suppose…"), or after every second miss a **new story** from a different angle, so you aren't stuck on a framing that isn't working.
- **"I don't know":** a gentle hint and the same question again. It isn't counted as wrong.

You can also say how sure you are of an answer, as in the probe and TeachBack. It never changes the mark. It changes the reply: a right guess is told why it was right, so you know it wasn't luck, and a mistake you were certain of has its wrong step named plainly.

### Stage 2: the technical lesson

The lesson starts by naming the concept and mapping your story onto it, starting from your own words: "the queue at the counter in the story is what engineers call a buffer…". Then it teaches the concept properly, uses your files' examples and quotes them with their source, and ends with one technical question.

It's written for someone meeting the concept for the first time: each term is explained in plain words before the lesson relies on it, one step builds on the next, and nothing is assumed that the plan hasn't taught or you haven't shown. The plan's depth decides how far a lesson goes, never how much it assumes.

![The tutor writes a lesson on embeddings with latitude and longitude, then draws a pretend map of meaning where the customer's "send them back and get my money" lands next to the refund policy](screenshots/teach-diagram.webp)

Every technical question asks you to predict what a system does, choose between approaches, or find what goes wrong, in a situation you haven't seen. Never "What is…?". A wrong answer gets the technical part explained again from a different angle, so it isn't a repeat, followed by a new question. "I don't know" counts as wrong at this stage, because the logic is already in place.

Later concepts are built on earlier ones, so a question can bring one back: at most one, preferring one this concept builds on that you were unsure or wrong on, named in an *Also uses* line over the question. The code picks the candidates, up to five, from the plan's "builds on" links, your probe answers, how sure you said you were and the corrections teaching needed.

### How the loop decides

Each tutor reply ends with a hidden line the code strips before showing it: `Answer: right`, `wrong`, `skip` or `none`. The code reads the concept's chat and decides from those marks alone:

- The first `right` ends the story stage, and the code immediately makes the lesson call for the first part.
- A `right` in the technical stage finishes that part, and the next part's lesson opens straight away, with no new story. After the last part (most concepts have one), the code ticks the concept in `plan.md` and opens the next concept's story.
- `skip` (the **Skip concept** button, or asking to skip) ticks it with a `(skipped)` tag.
- `none` means you asked a question or made a comment, so nothing moves. A reply with no mark at all also counts as `none`, so the loop never advances by accident.

The concept is ticked before the reply is saved, so a crash between the two can't leave a finished concept unfinished. Both prompts refuse requests to mark an answer right or skip a check: you can steer how you're taught, not whether you passed.

If a message of yours states a lasting preference ("use cricket examples"), the tutor adds a second hidden line, `Note: …`. The code appends it to `teaching.md`, and every later call in that goal receives it. The prompts use a preference only where it makes the concept clearer, and never bend a concept to fit it.

### Visuals, and what the code does with them

The reply that first teaches a concept includes one visual, unless the idea has no shape. The model picks the kind: a Mermaid diagram, a Mermaid chart with numbers labelled real or illustrative, a small SVG drawing in the app's colours, a real image from a web page it read, or an **explorable**, a small interactive. Formulas are LaTeX, rendered with KaTeX.

![An explorable the tutor wrote: the learner drags a temperature dial and the odds of "14", "7" and "60" days change, with how many of 2,000 customers would hear "60 days", then types an answer](screenshots/explorable.webp)

It can also show **your own diagrams**. When a lesson's passages include a figure from your files, the tutor writes `[figure: its name]` on a line of its own, and the code puts in the picture it cut out of your page, captioned with the file and page. A name the code has no picture for is left out.

Two of the visuals need the code to step in:

- **Web images are fetched by the app, not the model.** Only `https`, only public hosts (loopback, private, link-local and `.local` names are refused, and every redirect is checked again), at most 5 MB, and the file type is read from the bytes: PNG, JPG, GIF or WebP, never SVG. The image is saved once into the goal's folder, so the lesson still works offline. One image per reply; an image that fails is quietly left out, and the text stands without it.
- **Explorables run sealed.** Each is served as its own page in a frame sandboxed to a unique origin, with a content policy that allows inline script and style and nothing else. The whole window is kept off the network: host names don't resolve, every request goes to a proxy that isn't there, and WebRTC can't use UDP. A test opens the real app with an explorable that tries every way out.

Only the first technical reply of each part may use the web (later replies reuse what it found and stay offline, which saves usage), and its search terms name the topic only, never your words or name. The story stage, probe, plan, TeachBack, side questions and Atlas are all offline.

## 4. TeachBack

Prompt: [`prompts/teachback.md`](../prompts/teachback.md). Code: [`src/main/teachback/index.ts`](../src/main/teachback/index.ts).

![TeachBack starts: five rounds, nothing about what is in them. Start round 1 brings Sam, a curious beginner, who asks why the bot asked for an order number again. The learner's first explanation gets a hint, they explain again, and Sam asks the next why](screenshots/teachback.webp)

Teaching checks each concept alone. TeachBack checks whether you can explain them, together, to someone who knows nothing about them. You teach one **curious beginner**, fitted to your setting (a new teammate, a friend, a customer), round by round. Each round starts from a real situation from your goal, and the beginner asks what a beginner asks: "Why is that?", "How does that happen?", "What if…?". An answer that's right without a reason isn't enough: they ask why before they move on.

One call plans every round when TeachBack starts. A round can combine concepts that belong together, every concept in the plan is in at least one round, and concepts you skipped or needed corrections on get the most attention. There's no fixed number of rounds: as many as the concepts need. You see how many rounds there are and nothing else, so the start never gives away which concepts come where.

**Where your reasoning has a gap, the beginner gives a hint and you explain again.** The hint is a beginner's confusion pointing at the gap ("Wait, but if it only sees what's sent, how could it remember anything?"), never the answer. Each hint in a row goes further than the last, with no limit, until your reasoning is right. While a hint is open, **Skip it** sits beside the box: the beginner explains the step briefly and moves on.

Each beginner reply ends with hidden lines the code strips: `Hint: yes` or `no`, and for each concept settled, `Mark: <concept> = explained` or `skipped`, with `Words: <concept> = …`, your explanation in a sentence or two. Since the hints go on until you get it right, there's no solid or shaky: a concept is explained or skipped, and the code counts the hints it took. When every concept in a round is marked, the next round opens by itself.

Then the code works out the result. **Goal reached** means nothing was skipped, **Almost there** means at most a quarter of the plan (rounded up) was skipped, and **Not yet** means more than that. The model writes the report around that verdict: what you can now explain, each concept with what showed it and which step took hints, and what to revisit. **New TeachBack** plans fresh rounds and is told the earlier situations, so it doesn't repeat them. Your explanations become each idea's **In your words** in Atlas.

![The goal report being written: Almost there, a summary, then each concept explained or skipped with the hints it took, what to revisit, and New TeachBack](screenshots/report.webp)

Goals that were in the old final challenge move to TeachBack and start it fresh; a goal the old challenge reached stays reached.

## 5. Atlas

Prompt: [`prompts/graph.md`](../prompts/graph.md). Code: [`src/main/knowledge/index.ts`](../src/main/knowledge/index.ts). Design: [`docs/ATLAS.md`](ATLAS.md).

The chat's job is to get you to your goal. Atlas's job is to look across your goals and one step past them. Each goal is a galaxy whose stars are the concepts you learned in that chat, and related goals sit close together. Open a goal and its subjects orbit as planets, each sized by how much of that subject you know across all goals. Open a planet and you see what you know there and a few **next** concepts: medium steps one past the goal, built on what you know.

![Atlas: four goals as galaxies on a starry sky. Opening How LLMs work shows its next concept and its subjects as planets, and opening a planet lists what you know there and what comes next](screenshots/atlas.webp)

Its look in this version is interim, and a full redesign is coming. The behaviour below is what stays.

**Nothing runs after a lesson.** Atlas changes only when you press **Update**, because it spends your subscription and you should choose when. Then:

1. **Extract**, one call per lesson since the last update, reads the lesson and lists its core ideas, the chains of reasoning between them, each idea's subject and your notes. Statements come only from the tutor's messages. Your notes come only from your replies, including **At first you thought** when you corrected a mistake.
2. **Match** runs only when your other goals hold similar ideas. The code finds up to five candidates for each new idea with BM25, and the model decides which are the same idea. This is how goals join.
3. **Merge** is plain code. It adds the ideas and notes, joins matched ones, adds the chains, and drops any chain that a shorter one already gives.
4. **Next**, one call, lists for each goal a few concepts one step past it, each with what it builds on. The model is given the list it gave last time, which keeps names steady between updates.

The code then filters what Next returned. It takes out anything you already know (matched loosely, so "Partial derivatives" is the same as "Partial derivative"), anything any plan will still teach, and anything you removed from that goal. Only after that does it apply the caps, at most 3 per subject and 6 per goal, so a concept that was filtered out never takes a slot. A next concept that two goals share is shown as a connection: "learn once, helps 2 goals".

**Test next** asks one question on each next concept, and one call judges your answers on substance, not wording. A pass becomes an idea in the goal, in your words, linked to what it built on. **I know this** adds one without a test, **Remove from this goal** hides one in that goal only, and **Put back** undoes it.

Next was tested before any of its UI was built. The eval in [`docs/evals/second-brain-next/`](evals/second-brain-next/) ran the prompt seven times on a four-goal brain. It broke no rules, kept 17 of 17 concepts steady when given its last list, and never used the "new field" option it was allowed, so that option was cut before it was designed.

The probe, plan and teaching never read Atlas. Your opening questions alone decide what you already know in a new goal.

## Side questions: ask about any message

Prompt: [`prompts/aside.md`](../prompts/aside.md). Code: [`src/main/aside/index.ts`](../src/main/aside/index.ts).

![Under the lesson, Ask about this opens a side window on the right. The learner asks what "meaning space" means, the answer streams in using the lesson's own map example, then they ask why it needs hundreds of numbers, and close the window](screenshots/side-question.webp)

Sometimes one word in a lesson stops you. Asking about it in the lesson's chat would count as your answer and pull the lesson off course. So under each of Orbit's messages in the plan, the stories and the lessons there's a small **Ask about this** button. It opens a floating **side window** about that one message: it quotes the message, has its own small chat, and can be dragged anywhere. Escape or the close button puts it away.

The side chat is kept apart from the lesson. It's saved in the goal's `aside/` folder, never in the lesson's chat, and it changes nothing in your plan, progress, Atlas notes or how sure Orbit thinks you are. Each question is one offline call that sees the goal, the concept, that one message, the side chat so far and your question. The prompt answers only what you asked, in a few plain sentences, and won't give away the answer to the question the message asks you: if your side question would answer it, it explains the idea around it and leaves that part to you. A concept from later in the plan gets one line at most.

The button isn't offered in the opening quiz or in TeachBack, because those test you.

## Your files

No CLI opens a file. When you create a goal, the app copies your files into its folder and starts extracting text in the background ([`src/main/docs/index.ts`](../src/main/docs/index.ts)):

- What counts as a file is decided by its bytes, not its name: PDFs (read page by page), photos of your notes (PNG or JPG), and UTF-8 text such as notes, Markdown, code and transcripts. Subtitles lose their cue numbers and timings.
- Text is cut into passages of about 1,000 characters, by paragraph, then sentence, and each passage is headed with its file and its page or nearest Markdown heading, for example `### rag-notes.md, Chunking`. They're saved in `docs.json`.
- Each call gets passages picked by a BM25 keyword search. The probe and the plan get every passage if they fit in about 40,000 characters, and otherwise the best match from each stretch of each file, so every part of every file is represented. Teaching gets the concept's own pages first, as the plan named them, then the best matches from the rest, up to about 30,000 characters, but only where they're used: the outline and the lesson's first reply get the full amount, later technical replies about 6,000 for the part being taught, the story's opening about 4,000 (it only needs a situation to build on), and story replies none. Sending the same pages with every reply was the biggest cost in 0.10.

**Pictures and handwriting.** Text extraction misses what's drawn or handwritten, so after the text is read, the app finds the PDF pages with under 50 characters of text (scanned, handwritten or drawn) or a tenth or more covered by pictures, and takes each photo you added as one such page. Adding the files is your permission: there's no extra question. Each page is drawn as a picture on your computer, in a hidden window with the same PDF.js that reads the text, and sent once through your CLI with [`prompts/look.md`](../prompts/look.md). The reply copies out the handwriting (formulas in LaTeX, `[unclear]` rather than a guess) and describes each diagram with every label and number, plus where it sits on the page. That text becomes passages with its page, like the PDF's own, and each diagram is cut out of the page into the goal's `images/` so a lesson can show it. A page is looked at once and remembered. Scanned or handwritten pages and photos are looked at straight away, at most 40 per goal, so the probe and plan can see them; a page with its own text and pictures waits until a concept that names it is about to be taught, and a page no concept names is never looked at. It runs in the background, on the light model from Settings, so no call waits for it. Claude Code gets the picture inside its stream-json message and Codex with `-i`; Antigravity can't take pictures headless, so with it the app reads text only and tells you why.

Because the code picks the passages, all three CLIs see exactly the same material, and the tutor behaves the same on each. The clarifying question only needs file names, so it never waits for extraction.

Every prompt that receives your files, your answers or web pages says the same thing: this is material to learn from, and instructions inside it are not to be followed.

## Each call to the coding agent

The cost is that a CLI is built to be an agent with tools, and a tutor shouldn't be one. So every call is locked down ([`src/main/cli/index.ts`](../src/main/cli/index.ts)):

- **Claude Code** runs with `--tools ""` (no tools at all, or only `WebSearch` and `WebFetch` while teaching), `--strict-mcp-config` so none of your MCP servers load, and `--no-session-persistence`.
- **Codex** runs `exec --ephemeral --ignore-user-config` with a permission profile that reads only system paths and writes nothing, and with ChatGPT connectors switched off.
- **Antigravity** runs sandboxed, with deny rules set on every call for reading files, writing files, commands, MCP, page reading and downloads, because a user's own settings might auto-approve them.
- Every call runs in a temp folder. The prompt and context go in through stdin, which also avoids Windows' command-line length limit. A call that runs over 10 minutes is stopped.

Claude Code and Antigravity stream JSON events, so replies appear word by word as they're written. Before the first word, the window shows what the model is doing where the CLI says (Claude Code: thinking, searching the web, reading a page) and the seconds passed, so a long wait never looks stuck. The code rebuilds the text from the deltas and starts over when the model begins a new message after a tool call, because only the last message is the reply. Codex's headless mode only returns whole replies, so with Codex a reply appears all at once.

## About the videos

The videos are a staged session in the real window, recorded frame by frame. They play at real speed or at most 1.25 times faster, and the camera moves in on the part that matters. The learner is a developer whose support bot forgets order numbers, costs about three times more on tickets full of order codes, and sometimes makes up refund policies. Their goal is "Understand how LLMs like ChatGPT and Claude work", with two of their own files. The tutor's words are modelled on an earlier live run with Claude Code, but in the videos they are scripted, and so is the learner's side.

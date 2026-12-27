# The map

A clickable version of the three diagrams in the [README](../../README.md) and [ARCHITECTURE.md](../../ARCHITECTURE.md), made with [LikeC4](https://likec4.dev). Every main part has a card with its details.

## Open it

You need [Node](https://nodejs.org) 22.24 or newer. From the project folder, run:

```bash
npx likec4@1.62.0 start docs/map
```

## Move around

- **Read a box's card:** click the small icon in the box's top right corner. It says what goes in, what comes out, the main rule and how it can fail.
- **Go deeper:** the small magnifier on **Teach** opens the learner's path, and the one on **Goal folder** shows what is saved.
- **See every picture:** click the title at the top left.

## The pictures

| Picture | What it shows |
|---|---|
| 1. The whole app | Every part of Orbit, and what they ask each other |
| 2. What you go through | One goal, from the first question to the report |
| 3. What is saved | The files on your computer, and how one leads to the next |

## The files

| File | What it holds |
|---|---|
| `app.c4`, `path.c4`, `data.c4` | The boxes and arrows of each picture |
| `views.c4` | The pictures |
| `look.c4` | Shapes and colours |

Every push checks that the map has no mistakes. A change on `main` also updates the online map.

The hand-drawn pictures in the documents are in [`docs/diagrams`](../diagrams). To change one, open its `.excalidraw` file at [excalidraw.com](https://excalidraw.com), then export it again as a light and a dark PNG. Change the map here too, so both say the same.

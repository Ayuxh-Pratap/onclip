<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/onclip-wordmark.svg" />
  <img src="public/brand/onclip-wordmark-light.svg" alt="onclip" height="56" />
</picture>

### The video editor whose agent edits with you, through the same controls you use.

[![CI](https://github.com/Ayuxh-Pratap/onclip/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ayuxh-Pratap/onclip/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-436_unit_·_123_e2e-00deba)
![Licence](https://img.shields.io/badge/licence-Apache--2.0-blue)

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) ·
[Design system](#design-system) · [Testing](#testing) · [Roadmap](#roadmap)

<img src="docs/screenshots/editor.png" alt="The onclip editor: the left panel inspecting a title, the player, the timeline and the chat" />

</div>

---

## What is onclip

onclip is a desktop web video editor: a player in the middle, a timeline along
the bottom, a control panel on the left and a chat on the right. Every edit, from
a drag, a key, the left panel or (soon) the agent in the chat, goes through one
timeline primitive, so each is a single named step you can undo.

> [!NOTE]
> onclip is in active development, built in slices from an approved prototype.
> Slices 1 and 2 (the layout, the timeline, the player and the left panel as a
> full control panel) are done. The simulated agent is slice 3. All data is an
> in-memory sample behind a data seam: there is no back end, real media or
> rendering yet.

## Features

<table>
<tr>
<td width="50%" valign="top">

### ✂️ A real timeline

Five tracks (Overlays, Video, Voiceover, Music, Captions). Move, trim, split,
duplicate and delete clips, with snapping to edges and the playhead. Select
several with Shift (click or box), nudge with Alt and the arrows, ripple delete,
copy, cut and paste at the playhead, drag a clip to another track. Markers, and
J / K / L shuttle.

</td>
<td width="50%" valign="top">

<img src="docs/screenshots/timeline.png" alt="The timeline with several clips chosen" />

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/screenshots/inspect.png" alt="Inspect on a text: style, type, layout and timing" width="320" />

</td>
<td width="50%" valign="top">

### 🎛️ Inspect every clip

Selecting a clip opens Inspect. A text takes a style (Title, Lower third,
Caption, Quote), a font, a size, a colour, a place and an entrance; footage takes
speed, volume and opacity; audio takes fades; a shape takes a colour. Start and
length are typed. Every change is one undoable edit, and the clip **replays from
its start** so you see the change at once (switch it off in the dock bar).

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧱 Layers that make sense

The **Video** track is the base layer: shots and blanks. **Overlays** is what
sits over it: text, a photo or footage from your media (or uploaded from your
computer), and shapes. Each clip shows an icon for what it is.

</td>
<td width="50%" valign="top">

<img src="docs/screenshots/overlays-chooser.png" alt="Overlays: Text, Media and Shape, with the media chooser open" />

</td>
</tr>
<tr>
<td width="50%" valign="top">

<img src="docs/screenshots/media-grid.png" alt="The media as a grid of cards" />

</td>
<td width="50%" valign="top">

### 🗂️ Your media, as a list or a grid

Add any kind of file with one button and watch it import while you keep
editing. Files on the timeline are marked; a press adds one at the playhead and a
drag drops it where you let go. Deleting a file that clips use warns you first,
and undo brings the clips back.

</td>
</tr>
</table>

<details>
<summary><b>More: preview, export, shortcuts, and the rest</b></summary>
<br />

| Preview                                                       | Export                                                            |
| ------------------------------------------------------------- | ----------------------------------------------------------------- |
| <img src="docs/screenshots/preview.png" alt="Preview mode" /> | <img src="docs/screenshots/export.png" alt="The export dialog" /> |

| Keyboard shortcuts                                                               | Deleting a file in use                                                                            |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/shortcuts.png" alt="The keyboard shortcuts dialog" /> | <img src="docs/screenshots/delete-warning.png" alt="The warning before deleting a file in use" /> |

- **Player** at 16:9, 9:16 or 1:1. Titles animate in as they will play; drag a
  title or an overlay to move it.
- **Undo and redo** for every edit, named on the button ("Undo: Split Kitchen
  wide.mp4 at 00:03.00").
- **Playback**: Space, J / K / L at 1×, 2× and 4×, frame and second steps, loop.
- **Captions**: the lines to edit and the look (generation comes with the agent).
- **Layout**: resizable side panels and dock, a timeline that runs between the
  panels, under the left one or full width, and a dock bar that gives way
  when it is narrow. `Ctrl+.` hides everything but the video.
- **Accessible**: every control is reachable from the keyboard, with a focus
  ring only for keyboard use, and `prefers-reduced-motion` is respected.

</details>

## Quick start

Requires **Node.js 22.12+** (developed on 24).

```bash
git clone https://github.com/Ayuxh-Pratap/onclip.git
cd onclip
npm install
npm run dev          # http://localhost:3000
```

| Command             | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Development server (with the Agentation feedback toolbar)       |
| `npm run build`     | Production build                                                |
| `npm run start`     | Serve the production build                                      |
| `npm run verify`    | Everything CI runs: types, lint, design lint, tests, build, e2e |
| `npm run test:unit` | Vitest unit and component tests (`test:watch` to watch)         |
| `npm run test:e2e`  | Production build, then Playwright end-to-end and visual tests   |

For the browser tests, run `npx playwright install chromium` once.

## How it works

```mermaid
flowchart LR
  subgraph Sources["Who edits"]
    P[Pointer and keys]
    L[Left panel and Inspect]
    A[Agent in the chat]
  end
  P & L & A --> T["Timeline primitive<br/>(the whole edit is its value)"]
  T --> H[History<br/>undo and redo, by source]
  T --> V[Player and timeline<br/>render the edit]
  T --> D[(EditorDataSource<br/>saves the edit)]
```

- **One edit path.** The timeline is a UI SDK primitive whose value is the whole
  edit. A drag, a key, Inspect or an agent each make one named change with its
  source; UI SDK's `createHistory` records it, and the data source saves it.
- **A data seam.** Components depend on one interface,
  [`EditorDataSource`](src/data/data-source.ts). Today it is in memory with a
  sample project; a real back end is swapped in at
  [src/data/index.ts](src/data/index.ts) and nothing else changes.
- **Pure rules, tested.** Every rule (snapping, trimming, ripple delete, paste,
  markers, the narrow dock bar) is a pure function beside its component, with a
  unit test.

```
DESIGN.md                    every design value
src/
  app/                       the route, layout and global stylesheet
  design-system/             generated tokens, the UI SDK theme
  components/ui/             UI SDK components, styled once; the icon set
  features/
    editor/                  the shell: store, side panels, mode switch, shortcuts
    left-panel/              project header, Media, track views, Captions, Inspect
    timeline/                the timeline primitive, its store and history, the dock
    player/                  the frame, with titles, overlays and captions
    export/ agent/ chat/     export dialog, agent bridge, chat
  data/                      the data seam, the in-memory source and seeds
tests/e2e, tests/visual      Playwright
```

The full plan is [docs/architecture.md](docs/architecture.md), and every product
decision, with its reason, is in [docs/decisions.md](docs/decisions.md).

## Design system

```
DESIGN.md  →  tokens.css (Tailwind theme) + tokens.ts  →  components/ui  →  features
```

- [DESIGN.md](DESIGN.md) holds every colour, size, radius, type level and
  duration, in Google's [design.md](https://github.com/google-labs-code/design.md)
  format. `npm run tokens:build` generates the Tailwind theme from it, with every
  Tailwind default removed, so **a class can only name a token**.
- [src/components/ui](src/components/ui) wraps each [UI SDK](https://ui-sdk.dev)
  component once, with its styling. It is the only folder that imports UI SDK.
- `npm run lint` fails on a class that is not a token (`p-5`, `w-[37px]`), on a
  literal colour, and on an import that breaks the layers.

[AGENTS.md](AGENTS.md) is the working rulebook: read it before changing `src/`.

## Testing

Tests are written before the code they cover.

| Layer      | Where                                    | What it proves                                                     |
| ---------- | ---------------------------------------- | ------------------------------------------------------------------ |
| Static     | `tsc`, ESLint, Prettier, token checks    | Types hold, imports follow the layers, every class is a token      |
| Unit       | `src/**/*.test.ts`                       | Every pure rule, the stores, the data layer, the token generator   |
| Component  | `src/**/*.test.tsx` (jsdom)              | Roles, names, keys and focus; an agent can find and drive controls |
| End to end | `tests/e2e` (Chromium, production build) | Every behaviour, as a person does it, in a real browser            |
| Visual     | `tests/visual`                           | Pixel comparison with benchmarks (set aside until new benchmarks)  |

**436** unit and component tests and **123** end-to-end tests pass on every
change. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs
`npm run verify` on Windows.

## Roadmap

- [x] **Slice 1**: the layout, the data seam, the timeline, the player, the
      export dialog
- [x] **Slice 2**: the left panel as the control panel; multi-select, nudge,
      ripple delete, copy and paste, markers, J / K / L, track moves; media,
      overlays, Inspect
- [ ] **Slice 3**: the simulated agent in the chat, approvals, caption
      generation, share links and the export flow
- [ ] Real media, rendering and a real AI model
- [ ] A back end, accounts and persistence
- [ ] Phone and tablet layouts, a light theme

Controls for later slices are already in place, named and reachable, and marked
unavailable (Generate captions, Record a voiceover, Copy link, Export).

## Built on a reusable foundation

onclip grows out of [onlook-starter](https://github.com/Ayuxh-Pratap/onlook-starter):
a Next.js and UI SDK editor shell (rail, resizable panels, mode switch, chat),
driven by DESIGN.md and built test-first, with no video code. The foundation
lives in its own repository so it can seed other products; onclip adds the
video editor on top.

## Credits and licence

The editor shell is an independent rebuild of the shell of
[Onlook Studio](https://github.com/onlook-dev/onlook). **onclip is not the
Onlook product** and is not affiliated with or endorsed by Onlook; it ports some
of Onlook's open-source logic under its Apache-2.0 licence (see
[NOTICE](NOTICE) and [docs/provenance.md](docs/provenance.md)) and contains no
Onlook logo or icon.

Licensed under **Apache-2.0**. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

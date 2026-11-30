# onclip

onclip is a video editor whose chat agent edits the video with you, through the
same controls you use. It is built on **onlook-starter**, an independent
rebuild of the editor shell of [Onlook Studio](https://github.com/onlook-dev/onlook)
as a Next.js application, and keeps that shell: the icon rail, the resizable
left panel, the mode switch (Edit, Preview, Export) and the resizable
chat panel. In the middle is a player, and along the bottom a timeline docked
from the rail to the chat. One route, dark theme, desktop.

It is being built in slices from an approved prototype. This slice is the
layout, the data seam, the timeline, the player, and (slice 2) the left panel
as the control panel with the timeline's editing features. The simulated agent
comes next. All
data is dummy data behind the data seam ([src/data](src/data)); there is no
back end, database or real media, and none has been chosen.

**Branches.** `onclip` (the default) is this product. `main` is the untouched
onlook-starter it was built from.

**This is not the Onlook product** and is not affiliated with or endorsed by
Onlook. It ports some of Onlook's open-source logic under its Apache-2.0 licence
(see [NOTICE](NOTICE) and [docs/provenance.md](docs/provenance.md)) and contains
no Onlook logo or icon. The product name lives in one constant,
`PRODUCT_NAME` in [src/lib/product.ts](src/lib/product.ts).

## Run it

Requires Node.js 22.12 or newer (developed on 24).

```bash
npm install
npx playwright install chromium   # once, for the browser tests

npm run dev        # development server on http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
```

`npm run dev` also shows the Agentation toolbar in the corner, for sending UI
feedback. It is a development dependency and is never part of a production
build.

## Test it

```bash
npm run verify
```

`verify` runs, in order: the type check, lint (ESLint, Prettier, and the token
and class checks), the `DESIGN.md` lint, the unit and component tests, a production build,
and the end-to-end and visual tests against that build. CI
([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the same command.
The visual benchmark test is set aside until the new UI is approved and new
benchmarks are captured ([docs/decisions.md](docs/decisions.md), 16).

| Command                 | What it runs                                                                |
| ----------------------- | --------------------------------------------------------------------------- |
| `npm run typecheck`     | `tsc` in strict mode                                                        |
| `npm run lint`          | ESLint with no warnings allowed, Prettier, the token check, the class check |
| `npm run classes:check` | Every Tailwind class exists and is made of `DESIGN.md` tokens               |
| `npm run design:lint`   | The design.md linter on `DESIGN.md`                                         |
| `npm run test:unit`     | Vitest: unit and component tests                                            |
| `npm run test:e2e`      | A production build, then Playwright: end-to-end and visual                  |
| `npm run test:watch`    | Vitest in watch mode                                                        |

## What works

Every behaviour below is real state in typed React code and has tests.

- **Timeline.** Five tracks (Titles, Video, Voiceover, Music, Captions), each
  clip tinted with its kind's colour. Press a clip to select it; drag its body
  to move it and its edges to trim it, never into a neighbour or past either end
  of its file, snapping to the other edges and the playhead. The cut tool
  splits a clip where it is pressed; the pan tool drags the lanes. Press or drag
  the ruler to move the playhead. Split, duplicate and delete from the bar or
  with `s`, `Ctrl+D` and `Delete`. Mute or hide, and lock, appear on a track
  while it is hovered. Zoom with the buttons, the slider, `=` and `-`; fit the
  whole video into view. Clips are toggles: Tab reaches them and Enter selects.
- **Undo and redo.** Every edit is one step, named on the button ("Undo: Split
  Kitchen wide.mp4 at 00:03.00"). `Ctrl+Z` and `Ctrl+Shift+Z`. The history is
  UI SDK's, which records who made each change, so the agent's changes can be
  taken back on their own.
- **Playback.** Play and pause with the button or Space; the playhead runs,
  the view follows it, and it stops at the end or loops. The arrow keys step a
  frame (30 fps), Shift steps a second, Home and End jump.
- **Player.** The frame fits the uncovered part of the ground at 16:9, 9:16 or
  1:1, chosen from the format menu above it (an undoable edit). The shot under
  the playhead is named on a placeholder; titles appear and animate in as they
  will play, and captions sit near the bottom. Drag a title to move it. With no
  clips, the player asks for footage.
- **Timeline dock.** Opens 252px tall and drags between 160 and 440px, or moves
  with the arrow keys; it keeps its height when the window changes size. It
  runs under the left panel; the rail and the chat stay full height.
- **Edit / Preview, and Export.** By click or by arrow keys on the switch, or
  with `e` and `p`. Preview puts the panels and the timeline away and keeps play
  and the timecode under the video. Export, beside the switch, opens a dialog
  over the dimmed editor: the format and resolution, and what the file will be
  (rendering comes later).
- **Side panels.** Drag a handle, or focus it and use the arrow keys. The left
  panel stays between 200 and 480px, the chat panel between 280 and 800px, and
  neither can come within 12px of the Edit/Preview switch. They keep their
  pixel widths when the window changes size.
- **Hide chrome.** `Ctrl+.` or `Ctrl+\` (Command on macOS) hides the panels,
  the timeline and the mode band, leaving the video.
- **Dock bar.** Play, go to start or end and the timecode; undo and redo;
  Select, Cut and Pan (`v`, `b`, `h`); split, duplicate and delete; loop, snap,
  zoom, and Fit, which a second press undoes. The wheel moves through time and
  Shift and the wheel zoom around the pointer; hold `h` to pan up and down; the
  playhead drags by its head. `t` adds a title at the playhead.
- **Tracks and width.** The tracks are their kinds' icons, each with a + that
  adds to the track (titles for now); right-click an icon to mute or hide it, or
  lock it. The button at the end of the dock bar sets the timeline's width:
  between the panels, under the left panel, or full width.
- **Chat, menus, tooltips, dialogs, focus, reduced motion.** As in the shell:
  the transcript, pinned prompt, composer, model menu and usage meter; menus
  with keyboard navigation and focus return; tooltips that wait 200ms; the
  focus ring only for keyboard navigation; springs and entrances land at once
  with `prefers-reduced-motion`.
- **Left panel.** The rail's six views: Media (footage, photos and audio as a
  list or a grid of cards; a press adds at the playhead, a drag drops on the
  timeline; Add media brings in sample files with progress), Overlays (Text,
  Media and Shape), Video (Video and Blank), Voiceover and Music, each with the
  clips on its track (an icon says what each is) and the track's switches and
  level, and Captions (the lines to edit, the look). Media in Overlays and
  Video opens a chooser of the project's files, with Upload from your
  computer. Selecting a clip opens Inspect, its fields each one undoable edit;
  a text's Style (Title, Lower third, Caption, Quote) gives it that look, Start
  and Length are typed, a shape takes a colour, and each change replays the
  clip (Replay on change, in the dock bar, turns that off). Media marks the
  files in use and deletes a file from its right-click menu, warning first when
  clips use it. The header holds the project's name, its format and Share.
- **Editing.** Shift and a click, or Shift and a drag on an empty lane, select
  several clips, which then drag, delete, duplicate and nudge together. Alt and
  an arrow nudge (Shift for a second), Shift+Delete deletes and closes the gap,
  Control+C, X and V copy, cut and paste at the playhead. M adds a marker,
  Shift+M and Alt+M jump between them, and a pressed marker is chosen, nudged
  and deleted like a clip. J, K and L shuttle. A clip dragged up or
  down moves to a track that takes it.

## What does not work yet

These controls are in the picture, are named and reachable, are marked
`aria-disabled`, and do nothing until their slice is built:

- The export dialog's Export button. The player's Import media.
- Left panel: Generate captions, Record a voiceover, Share's Copy link.
- Chat: Agent sound, Select an element, the Add menu's items, the Auto
  permission mode, "Connect another agent".
- Main menu: everything except View. Help menu: everything except Keyboard
  shortcuts.

Sending a message appends it to the transcript. **Nothing replies yet**: the
simulated agent is the third slice.

## Follow-ups

Not built, and not chosen:

- The simulated agent, approvals, and the export, share and caption flows
  (slice 3).
- The shell's pages, frames and artifacts are still in the data snapshot,
  though nothing shows them now.
- A real AI model behind the agent, real media, rendering and export.
- Authentication, accounts, a back end, a database or any persistence: the
  data is an in-memory sample that resets when the page reloads.
- New visual benchmarks, once the new UI is approved.
- Phone and tablet layouts. Below about 1100px wide the panels crowd the
  player; nothing breaks, but it is not designed.
- A light theme.

## Architecture

The plan the code follows is [docs/architecture.md](docs/architecture.md).
In short:

```
DESIGN.md                    every design value
src/
  app/                       the route: layout, page, global stylesheet
  design-system/             generated tokens, the UI SDK theme
  components/ui/             UI SDK components, styled once; the icon set
  features/
    editor/                  the shell: store, side panels, mode switch, shortcuts
    rail/                    main menu, view switch, Help
    left-panel/              project header, Share, Media, track views, Captions, Inspect
    player/                  the video frame, titles and captions over it
    timeline/                the timeline primitive, its store and history, the dock
    export/                  the export dialog
    agent/                   the UI SDK agent bridge
    chat/                    transcript, pinned prompt, composer, model, usage
    dev/                     development-only tools (Agentation)
  data/                      the data layer: interface, in-memory source, seeds
  lib/                       spring, class names, small helpers
tests/e2e, tests/visual      Playwright
scripts/                     token generator, token check, dev aids
```

- **State.** Zustand stores per mounted editor: the editor's
  ([src/features/editor/store.ts](src/features/editor/store.ts): mode, hidden
  chrome, left view, panel widths, dock height, tool), the timeline's
  ([src/features/timeline/store.ts](src/features/timeline/store.ts): the edit,
  selection, playhead, playback, zoom, clipboard, import) and the chat's. Rules
  are pure functions beside the components that use them (`timeline.ts`,
  `editing.ts`, `markers.ts`, `playback.ts`, `panel.ts`, `frame.ts`,
  `panels.ts`, `sticky-plan.ts`, `spring.ts`), each with a unit test.
- **Edits.** The timeline is a UI SDK primitive whose value is the whole edit.
  Every edit, from a drag, a key, the player or an agent, is one change with
  its source; UI SDK's `createHistory` records it for undo, and the data source
  saves it.
- **Data.** Components depend on one interface, `EditorDataSource`
  ([src/data/data-source.ts](src/data/data-source.ts)). The only
  implementation is in memory, seeded with dummy data
  ([src/data/memory](src/data/memory)). The server component reads the first
  snapshot; the client talks to the same interface through
  `DataSourceProvider`. A real back end is swapped in at
  [src/data/index.ts](src/data/index.ts) and nothing else changes.
- **UI SDK.** Interactive parts are [UI SDK](https://ui-sdk.dev) components and
  behaviours: `Resizable`, `Menu`, `Tooltip`, `Popover`, `Dialog`, `Select`,
  `Slider`, `SegmentedControl`, `Toolbar`, `Toggle` and `ToggleGroup`,
  `Button`, `Textarea`, `Input`, `ScrollArea`, `Meter`, `Separator`,
  `useShortcut`, `definePrimitive` and `createChange` for the timeline,
  `createHistory`, and `createAgent`. Each is wrapped once, with its styling, in
  [src/components/ui](src/components/ui), which is the only folder that imports
  UI SDK; features import the wrappers.
- **Styling.** Tailwind CSS classes in the components. The Tailwind theme is
  generated from `DESIGN.md` and has no defaults, so a class can only name a
  token.
  [docs/provenance.md](docs/provenance.md) lists which behaviour comes from
  UI SDK and which is ported from Onlook.

## Design system

```
DESIGN.md  →  tokens.css (Tailwind theme) + tokens.ts  →  components/ui  →  features
```

[AGENTS.md](AGENTS.md) is the working rulebook: the layers, how to add a UI
SDK component, how to style, how focus works. Read it before changing `src/`.

1. [DESIGN.md](DESIGN.md) is the source of truth, in Google's
   [design.md](https://github.com/google-labs-code/design.md) format: tokens in
   YAML front matter, rationale in prose. `npm run design:lint` validates it.
2. `npm run tokens:build` parses it with the linter's own parser and writes
   [src/design-system/tokens.css](src/design-system/tokens.css) (the Tailwind
   theme, with every Tailwind default removed) and `tokens.ts` (the numbers
   behaviour code needs). A unit test fails if the committed files are not what
   `DESIGN.md` generates.
3. [src/design-system/theme.css](src/design-system/theme.css) sets every
   `--ui-*` token of UI SDK's stylesheet from a generated token. A unit test
   fails if one is missing or is a literal.
4. [src/components/ui](src/components/ui) wraps each UI SDK component with
   Tailwind classes; features compose those.
5. Components use tokens only. `npm run lint` fails on a class that does not
   exist or carries a value of its own (`p-5`, `w-[37px]`, `z-10`), on a
   literal colour, length or duration in any stylesheet, on a colour literal in
   any component, and on an import of UI SDK outside `src/components/ui`.

The linter reports no errors and two warnings on `DESIGN.md`, both expected:
timestamps are `#606060` on `#060606` (3.2:1, as in the benchmark), and the
published linter (0.4.0) does not yet know the `motion` section its own
specification defines.

## How to change things

**A design value** (a colour, a size, a duration): edit [DESIGN.md](DESIGN.md),
run `npm run tokens:build`, commit both. Never edit `tokens.css` or `tokens.ts`.

**A new token:** add it to `DESIGN.md` under `colors`, `typography`, `rounded`,
`spacing` (plain steps, `size.*` for the size of a thing, `layout.*` for the
frame of the window), `motion`, or `extensions` (shadows, opacity, stacking
order, the spring). Regenerate. It appears as a class: `bg-<colour>`,
`text-<type level>`, `rounded-<radius>`, `shadow-<name>`, `motion-<name>`, and
for every length `p-<name>`, `w-<name>`, `size-<name>` and so on. Opacity and
stacking order are used as `opacity-(--opacity-<name>)` and
`z-(--layer-<name>)`.

**A component:** if UI SDK has it, add `src/components/ui/<name>.tsx` (steps in
[AGENTS.md](AGENTS.md), "Adding a UI SDK component") and use it from a feature.

**Content** (the project, frames, transcript, models): edit
[src/data/memory/seed.ts](src/data/memory/seed.ts).

**The data source:** implement `EditorDataSource` and return it from
`createDataSource` in [src/data/index.ts](src/data/index.ts); read the first
snapshot from it in `getInitialSnapshot`. No component changes.

**A behaviour's rule** (a limit, a threshold): if it is a number, it is a token
in `DESIGN.md` (`spacing.layout.*`). If it is logic, it is a pure function in
the feature's folder with a test next to it: change the test first.

**A keyboard shortcut:** [src/features/editor/shortcuts.ts](src/features/editor/shortcuts.ts)
for the keys and description, `EditorShortcuts.tsx` for what it does.

**An icon:** [src/components/ui/icon.tsx](src/components/ui/icon.tsx).
The onclip mark is `Mark` in the same file; the standalone logo files (mark, wordmark
for dark and light backgrounds) are in [public/brand/](public/brand/), and the favicon is
[src/app/icon.svg](src/app/icon.svg). Keep all four in step.

**A route:** add a folder under `src/app/` as usual in the App Router. The
editor is `src/app/page.tsx`, a server component that loads the snapshot and
renders `EditorShell`.

## Testing strategy

Tests are written before the code they cover.

| Layer      | Where                                                           | What it proves                                                                                         |
| ---------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Static     | `tsc`, ESLint, Prettier, design.md lint, token and class checks | Types hold; imports follow the layers; every class exists and is made of tokens; `DESIGN.md` is valid  |
| Unit       | `src/**/*.test.ts`, `scripts/*.test.ts`                         | Each pure rule, with the numbers from Onlook's source; the stores; the data layer; the token generator |
| Component  | `src/**/*.test.tsx` (jsdom)                                     | Roles, names, keyboard, focus and callbacks; an agent can find and drive every control                 |
| End to end | `tests/e2e` (Chromium, production build)                        | Every behaviour listed above, in a real browser                                                        |
| Visual     | `tests/visual` (Chromium, production build)                     | The app against the benchmark screenshots                                                              |

Counts at the time of writing: 322 unit and component tests in 27
files, 100 end-to-end tests, 4 visual tests (set aside, see below). `node scripts/dev/mutate.mjs` breaks 18 rules
one at a time and checks that a test fails each time (18 of 18).

### Visual regression

**Set aside.** The editor at `/` is now the video editor, which the Onlook
benchmark does not show, so `tests/visual/benchmark.spec.ts` is skipped and the
benchmark files are untouched. New benchmarks are captured from the new UI once
it is approved by eye. What follows describes the method, which stays.

The benchmark is three screenshots of Onlook Studio's design lab, in
`tests/visual/benchmark/` (1280x720, 1440x900, 1920x1080). Each test loads the
app at that size, takes a screenshot, and compares it with
[pixelmatch](https://github.com/mapbox/pixelmatch). The diff image is attached
to the report. A fourth test checks that the comparison can fail.

- **Tolerance:** a pixel is different above a pixelmatch threshold of 0.1; a
  size passes when at most **0.4% of its pixels** differ
  ([tests/visual/tolerance.ts](tests/visual/tolerance.ts)).
- **Measured:** 0.24% at 1280x720, 0.17% at 1440x900, 0.25% at 1920x1080.
- **No masks.** The difference that remains is almost all icons and the logo,
  which are not Onlook's ([docs/decisions.md](docs/decisions.md), 1).
- The benchmark files are never written by a test run.
- The benchmark was captured in Chromium on Windows, so the visual tests are
  meaningful on Windows only; CI runs on `windows-latest`.

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

# Architecture and test plan

This is the plan the code follows. It describes what is built, not what might be.

## What this is

onclip, a video editor built on onlook-starter, an independent rebuild of the
editor shell of Onlook Studio (Apache-2.0) as a Next.js application: an icon
rail, a resizable left panel, a player with an Edit/Preview switch and a
Export tab, a timeline docked along the bottom, and a resizable chat
panel whose agent edits through the same controls. One route (`/`), dark theme
only, desktop first. The data is dummy data behind the data seam; there is no
back end yet.

## Priorities when two requirements disagree

1. A real Next.js app (App Router, TypeScript strict).
2. The approved prototype's layout and states, built from the shell's own
   look and behaviour (where they differ, the shell wins). The Onlook visual
   benchmark is set aside until new benchmarks are approved
   ([decisions.md](decisions.md), 16).
3. UI SDK is the foundation of the design system.
4. `DESIGN.md` is the source of truth for values.
5. Everything is test-driven.
6. Behaviour is state-driven and ported from Onlook's rules.

Decisions taken under this order are recorded in [decisions.md](decisions.md).

## Folder structure

```
DESIGN.md                    source of truth for every design value
src/
  app/                       routes only: layout, page, global stylesheet
  design-system/
    tokens.css               GENERATED from DESIGN.md: the Tailwind theme (never edited by hand)
    tokens.ts                GENERATED: the numbers behaviour code needs, and the token names
    theme.css                DESIGN.md tokens mapped onto UI SDK's --ui-* tokens
  components/
    ui/                      one file per UI SDK component, styled with Tailwind;
                             the only place that imports @ui-sdk/*; also the icon set
  features/
    editor/                  the shell: store, regions, shortcuts, layout rules
    rail/                    logo menu, the six views, Help
    left-panel/              project header and Share, Media, track views, Captions, Inspect
    player/                  the video frame, titles and captions over it
    timeline/                the timeline primitive, its store and history, the dock
    export/                  the export dialog
    agent/                   the UI SDK agent bridge
    chat/                    transcript, pinned prompt, composer, model, usage
    dev/                     development-only tools (Agentation)
  data/                      typed data layer: interfaces, in-memory mock, seeds
  lib/                       small framework-free helpers shared by features
tests/
  e2e/                       Playwright: every user-visible behaviour
  visual/                    Playwright: pixel comparison with the benchmark
scripts/                     token generator, token-usage check, class check
docs/                        this plan, decisions, provenance
```

Rules: `app/` holds no logic. A feature folder owns its components, its pure
logic (`*.ts`, no React, no DOM) and their tests, side by side. Features talk to
each other only through the editor store, the timeline store and the data
layer.

Styling is Tailwind classes in the components. The only stylesheets are
`app/globals.css` and the two in `design-system/`, and they may only use tokens
(`scripts/check-token-usage.mjs`). Every class must exist and be made of tokens
(`scripts/check-classes.mjs`). `@ui-sdk/*` is imported only in `components/ui`,
and `components/ui` imports nothing from `features/` or `data/` (ESLint
`no-restricted-imports`). All three run in `npm run lint`. The working rules,
with the steps for adding a component, are in [AGENTS.md](../AGENTS.md).

## Design-system hierarchy

```
DESIGN.md  ──generate──▶  tokens.css + tokens.ts  ──▶  theme.css (--ui-* mapping)
   (Google design.md        (the Tailwind theme)          (UI SDK web.css theme)
    format, linted)                                              │
                                                                 ▼
                                   components/ui (UI SDK + Tailwind) ──▶ features ──▶ screen
```

- `DESIGN.md` follows https://github.com/google-labs-code/design.md and is
  linted with its CLI (`npm run design:lint`).
- `scripts/build-tokens.mjs` parses `DESIGN.md` with the linter's own parser and
  writes `tokens.css` and `tokens.ts`. A unit test regenerates both in memory
  and fails if the committed files differ, so the theme cannot drift.
- `tokens.css` is a Tailwind `@theme` block that starts with `--*: initial`,
  which removes every Tailwind default. Colours become `--color-*`, type levels
  `--text-*` (with line height and weight), radii `--radius-*`, shadows
  `--shadow-*`, and every length (`spacing.*`, `spacing.size.*`,
  `spacing.layout.*`) one `--spacing-*` scale. Each `motion.*` token becomes a
  `motion-<name>` utility. Ratios, opacity, stacking order and the spring have
  no Tailwind namespace and are plain custom properties, used as
  `z-(--layer-panel)`.
- `app/globals.css` layers the styles as UI SDK's documentation asks: the
  `ui-sdk` layer first, then Tailwind, then `web.css` in Tailwind's `components`
  layer, so a utility class always wins over UI SDK's defaults.
- UI SDK ships unstyled behaviours and components plus an optional stylesheet,
  `@ui-sdk/core/web.css`, themed through `--ui-*` custom properties.
  `theme.css` sets every `--ui-*` token from a `DESIGN.md` token. That is UI
  SDK's own theming model; it has no other.
- `components/ui` wraps each UI SDK component the app uses (`Button`, `Toggle`
  and `ToggleGroup`, `Menu`, `Tooltip`, `Popover`, `Dialog`, `Resizable`,
  `SegmentedControl`, `Toolbar`, `ScrollArea`, `Input`, `Textarea`, `Meter`,
  `Separator`) under UI SDK's own part names, with Tailwind classes and the
  `data-*:` variants for state. Everything pressed shares one set of looks
  (`components/ui/control.ts`).
- Behaviours UI SDK ships in its core are used directly: `createChange` and
  `definePrimitive` (the timeline), `createHistory` (undo and redo by source),
  `createAgent` (the agent bridge), `createStickToBottom` (transcript follows
  its end), `useShortcut` (keyboard shortcuts).

## State model

One client store (Zustand), `features/editor/store.ts`, holds interface state:

| State          | Type                    | Written by             |
| -------------- | ----------------------- | ---------------------- |
| `mode`         | `'edit' \| 'preview'`   | mode switch, `e` / `p` |
| `chromeHidden` | `boolean`               | `mod+.`, `mod+\`       |
| `leftView`     | `'media' \| TrackId`    | rail, a track's +      |
| `inspecting`   | `boolean`               | a selection, the rail  |
| `panels`       | `{ sidebar, chat }` px  | resize handles         |
| `dockHeight`   | `number` px             | timeline handle        |
| `tool`         | `'select' \| 'blade' …` | dock bar, `v` `b` `h`  |

Reducers are pure functions tested without React. Derived values (which panels
are hidden, what the panels and the dock cover, each panel's maximum width) are
pure selectors over the store. The chat feature keeps its own store for the
transcript, model, effort and draft.

The timeline keeps its own store, `features/timeline/store.ts`, which
`TimelineProvider` makes from the snapshot's `video`:

| State       | Type                                                   | Written by                                |
| ----------- | ------------------------------------------------------ | ----------------------------------------- |
| `timeline`  | `Timeline` (format, clips, captions)                   | the timeline primitive's `onValueChange`  |
| `selection` | `{ kind: 'clip', ids } \| { kind: 'cue', id } \| null` | clips, Shift, the box, the player, Escape |
| `time`      | seconds                                                | ruler, clips, arrows, playback clock      |
| `playing`   | `boolean`                                              | play buttons, Space, J/K/L                |
| `rate`      | -4 to 4 (0 stopped)                                    | J/K/L, play buttons                       |
| `clipboard` | copied clips and their offsets                         | Control+C, Control+X                      |
| `importing` | files coming in, with progress                         | Media's Import                            |
| `zoom`      | pixels per second                                      | zoom buttons and slider, `=` `-`, fit     |

No control changes `timeline` itself. An edit is worked out by a pure function
in `timeline/timeline.ts` and applied through the `timeline` primitive
(`timeline/timeline-primitive.ts`) as one change with its source, so UI SDK's
`createHistory` records it, and an agent's step takes the same path as a
person's drag. Undo and redo seek that history. Every accepted edit is saved
through `EditorDataSource.saveTimeline`.

The agent bridge (`createAgent`) is made once per editor by
`features/agent/AgentBridgeProvider.tsx`. The history uses it now; the
simulated agent will.

## Data layer

`src/data/types.ts` defines the domain: `Project`, `Page`, `CanvasFrame`,
`Artifact`, `TranscriptMessage`, `ModelOption`, `Usage`, and the video:
`VideoProject` (frame rate, `Track`s, `MediaAsset`s and the `Timeline`). A
`Timeline` holds the format, the `Clip`s (`MediaClip` or `TextClip`) and the
`CaptionCue`s. The Designs list is the current page's frames, newest first; it
is not a separate entity. `src/data/data-source.ts` defines the one interface
components depend on:

```ts
interface EditorDataSource {
  getSnapshot(): Promise<EditorSnapshot>; // everything the shell opens with
  sendMessage(input: SendMessageInput): Promise<TranscriptMessage>;
  clearTranscript(): Promise<void>; // a new chat
  setModel(selection: ModelSelection): Promise<ModelSelection>;
  saveTimeline(timeline: Timeline): Promise<Timeline>; // the video's edits
  renameProject(name: string): Promise<Project>;
  importMedia(files: ImportFile[]): Promise<MediaAsset[]>; // a simulated import
}
```

`src/data/memory/` is the only implementation: an in-memory source seeded from
the lab's sample transcript and the prototype's dummy video
(`memory/video-seed.ts`, which can be deleted, or kept for tests, when real
data arrives). The server component `app/page.tsx` reads the seed snapshot and
renders the shell with it; the client reaches the same interface through
`DataSourceProvider`. A real back end implements `EditorDataSource` and is
swapped in at `src/data/index.ts`; no component changes. There are no route
handlers because nothing in scope needs one.

## Behaviour: where each rule lives

Each behaviour is a pure function, with the React wiring next to it.
`docs/provenance.md` maps every ported one to its origin.

| Behaviour                                        | Pure logic                        | Wiring                                          |
| ------------------------------------------------ | --------------------------------- | ----------------------------------------------- |
| Timeline edits, snapping, ruler                  | `timeline/timeline.ts`            | `timeline/ClipView.tsx`, provider               |
| Playback, selection, zoom                        | `timeline/store.ts`               | `timeline/usePlayback.ts`, dock bar             |
| Player frame and title entrance                  | `player/frame.ts`                 | `player/Player.tsx`                             |
| Panel limits and switch clearance                | `editor/panels.ts`                | `editor/SidePanels.tsx`                         |
| Panel and dock cover                             | `editor/store.ts` (`selectCover`) | player, left panel                              |
| Several clips, nudge, ripple, paste, track moves | `timeline/editing.ts`             | `ClipView.tsx`, `TimelineSurface.tsx`, provider |
| Markers                                          | `timeline/markers.ts`             | `timeline/MarkerFlag.tsx`                       |
| J/K/L                                            | `timeline/playback.ts`            | `editor/EditorShortcuts.tsx`                    |
| Left panel views, import                         | `left-panel/panel.ts`             | `left-panel/*View.tsx`, `Inspect.tsx`           |
| Edit / Preview                                   | `editor/store.ts`                 | `editor/ModeSwitch.tsx`                         |
| Hide chrome, `e` / `p`, edit keys                | `editor/shortcuts.ts`             | `editor/EditorShortcuts.tsx`                    |
| Pinned prompt                                    | `chat/sticky-plan.ts`             | `chat/useStickyPrompt.ts`                       |
| Tooltip timings                                  | tokens (`motion.tooltip-*`)       | `components/ui/tooltip.tsx`                     |
| Keyboard-only focus ring                         | `lib/focus-modality.ts`           | `editor/EditorShortcuts.tsx`                    |
| Pixel sizes over shares                          | `lib/share.ts`                    | `SidePanels.tsx`, `Dock.tsx`                    |

## Test pyramid

| Layer      | Tool                                                            | What it proves                                                                                        |
| ---------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Static     | `tsc`, ESLint, Prettier, design.md lint, token and class checks | types hold, imports follow the layers, every class exists and is made of tokens, `DESIGN.md` is valid |
| Unit       | Vitest                                                          | every pure function and reducer, with the numbers from Onlook's rules                                 |
| Component  | Vitest + Testing Library (jsdom)                                | roles, names, keyboard, focus and callbacks of each component                                         |
| End to end | Playwright against the production build                         | every user-visible behaviour in a real browser                                                        |
| Visual     | Playwright + pixelmatch                                         | the app matches the benchmark screenshots at three sizes                                              |

Tests are written before the code they cover. `npm run verify` runs every layer
in order; CI runs the same command.

## Visual regression

Set aside while the new UI awaits approval ([decisions.md](decisions.md), 16):
the test is skipped and the benchmark files are untouched. The method below
stays for the new benchmarks.

- Benchmark: `tests/visual/benchmark/{laptop,desktop,wide}.png`, copied
  unchanged from the clone's reference capture (1280x720, 1440x900, 1920x1080).
- Method: Playwright loads `/` in Chromium at each size, waits for fonts and
  the transcript's first paint, takes a viewport screenshot and compares it
  with the benchmark using pixelmatch. The diff image is attached to the report.
- No masks. Known differences (icons and logo, see decisions) are counted in
  the tolerance, not hidden.
- Tolerance is stated in `tests/visual/tolerance.ts` and in the README, with
  the measured value beside it.
- The benchmark files are never written by the test run: there is no
  "update snapshots" path for them.
- The benchmark was captured on Windows; text rasterises differently on other
  systems, so CI runs on `windows-latest`.

## Out of scope

A real AI agent, authentication, a database, live web pages inside frames and
the desktop shell. They are listed as follow-ups in the README and are not
stubbed.

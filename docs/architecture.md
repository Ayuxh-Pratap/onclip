# Architecture and test plan

This is the plan the code follows. It describes what is built, not what might be.

## What this is

onclip, built on onlook-starter: an independent rebuild of the editor shell of Onlook Studio (Apache-2.0) as a
Next.js application: an icon rail, a resizable left panel, an infinite canvas of
frames, a Design/Preview switch, a floating toolbar and a resizable chat panel.
One route (`/`), dark theme only, desktop first.

## Priorities when two requirements disagree

1. A real Next.js app (App Router, TypeScript strict).
2. The benchmark's visuals do not change.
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
    rail/                    logo menu, Files / Artifacts, Help
    left-panel/              project title, Pages, Designs, split, Artifacts
    canvas/                  camera, frames, mode switch, toolbar, previews
    chat/                    transcript, pinned prompt, composer, model, usage
  data/                      typed data layer: interfaces, in-memory mock, seed
  lib/                       small framework-free helpers shared by features
tests/
  e2e/                       Playwright: every user-visible behaviour
  visual/                    Playwright: pixel comparison with the benchmark
scripts/                     token generator, token-usage check, class check
docs/                        this plan, decisions, provenance
```

Rules: `app/` holds no logic. A feature folder owns its components, its pure
logic (`*.ts`, no React, no DOM) and their tests, side by side. Features talk to
each other only through the editor store and the data layer.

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
- Behaviours UI SDK ships in its core are used directly: `createViewport`
  (canvas pan and zoom), `createStickToBottom` (transcript follows its end),
  `useShortcut` (keyboard shortcuts).

## State model

One client store (Zustand), `features/editor/store.ts`, holds interface state:

| State             | Type                     | Written by             |
| ----------------- | ------------------------ | ---------------------- |
| `mode`            | `'design' \| 'preview'`  | mode switch, `d` / `p` |
| `chromeHidden`    | `boolean`                | `mod+.`, `mod+\`       |
| `leftView`        | `'files' \| 'artifacts'` | rail                   |
| `panels`          | `{ sidebar, chat }` px   | resize handles         |
| `pagesHeight`     | `number \| undefined` px | Pages/Designs split    |
| `tool`            | `'select' \| 'pan' \| …` | toolbar                |
| `selectedFrameId` | `string \| null`         | canvas, Designs list   |
| `camera`          | `{ x, y, zoom }`         | mount fit, pan, zoom   |

Reducers are pure functions tested without React. Derived values (which panels
are hidden, what the panels cover, each panel's maximum width) are pure
selectors over the store. The chat feature keeps its own store for the
transcript, model, effort and draft.

## Data layer

`src/data/types.ts` defines the domain: `Project`, `Page`, `CanvasFrame`,
`Artifact`, `TranscriptMessage`, `ModelOption`, `Usage`. The Designs list is
the current page's frames, newest first; it is not a separate entity.
`src/data/data-source.ts` defines the one interface components depend on:

```ts
interface EditorDataSource {
  getSnapshot(): Promise<EditorSnapshot>; // everything the shell opens with
  sendMessage(input: SendMessageInput): Promise<TranscriptMessage>;
  clearTranscript(): Promise<void>; // a new chat
  setModel(selection: ModelSelection): Promise<ModelSelection>;
}
```

`src/data/memory/` is the only implementation: an in-memory source seeded from
the lab's sample project. The server component `app/page.tsx` reads the seed
snapshot and renders the shell with it; the client reaches the same interface
through `DataSourceProvider`. A real back end implements `EditorDataSource` and
is swapped in at `src/data/index.ts`; no component changes. There are no route
handlers because nothing in scope needs one.

## Behaviour: where each rule lives

Each behaviour is a pure function ported from Onlook's source, with the React
wiring next to it. `docs/provenance.md` maps every one to its origin.

| Behaviour                         | Pure logic                        | Wiring                           |
| --------------------------------- | --------------------------------- | -------------------------------- |
| Canvas camera fit                 | `canvas/camera.ts`                | `canvas/Canvas.tsx`              |
| Panel limits and switch clearance | `editor/panels.ts`                | `editor/SidePanels.tsx`          |
| Canvas cover                      | `editor/panels.ts`                | toolbar, mode band               |
| Pages/Designs split               | `left-panel/page-split.ts`        | `left-panel/Sections.tsx`        |
| Design / Preview                  | `editor/store.ts`                 | `canvas/ModeSwitch.tsx`          |
| Toolbar fold                      | `lib/spring.ts`, `canvas/fold.ts` | `canvas/Toolbar.tsx`             |
| Hide chrome, `d` / `p`            | `editor/shortcuts.ts`             | `editor/EditorShortcuts.tsx`     |
| Pinned prompt                     | `chat/sticky-plan.ts`             | `chat/useStickyPrompt.ts`        |
| Tooltip timings                   | tokens (`motion.tooltip-*`)       | `components/ui/tooltip.tsx`      |
| Keyboard-only focus ring          | `lib/focus-modality.ts`           | `editor/EditorShortcuts.tsx`     |
| Toolbar previews                  | `canvas/tool-preview.ts`          | `canvas/ToolPreview.tsx`         |
| Frame title and ring              | `canvas/camera.ts`                | `canvas/Frame.tsx`               |
| Pixel widths over shares          | `lib/share.ts`                    | `SidePanels.tsx`, `Sections.tsx` |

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

# Editor Shell

An independent rebuild of the editor shell of [Onlook Studio](https://github.com/onlook-dev/onlook)
as a Next.js application: an icon rail, a resizable left panel (Pages, Designs,
Artifacts), an infinite canvas of frames, a Design/Preview switch, a floating
toolbar, and a resizable chat panel. One route, dark theme, desktop.

**This is not the Onlook product** and is not affiliated with or endorsed by
Onlook. It reproduces the look and behaviour of the shell and ports some of
Onlook's open-source logic under its Apache-2.0 licence (see [NOTICE](NOTICE)
and [docs/provenance.md](docs/provenance.md)). It contains no Onlook logo or
icon. "Editor Shell" is a placeholder name: change `PRODUCT_NAME` in
[src/lib/product.ts](src/lib/product.ts).

## Run it

Requires Node.js 22.12 or newer (developed on 24).

```bash
npm install
npx playwright install chromium   # once, for the browser tests

npm run dev        # development server on http://localhost:3000
npm run build      # production build
npm run start      # serve the production build
```

## Test it

```bash
npm run verify
```

`verify` runs, in order: the type check, lint (ESLint, Prettier, and the token
check), the `DESIGN.md` lint, the unit and component tests, a production build,
and the end-to-end and visual tests against that build. CI
([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs the same command.

| Command               | What it runs                                                               |
| --------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`   | `tsc` in strict mode                                                       |
| `npm run lint`        | ESLint with no warnings allowed, Prettier, `scripts/check-token-usage.mjs` |
| `npm run design:lint` | The design.md linter on `DESIGN.md`                                        |
| `npm run test:unit`   | Vitest: unit and component tests                                           |
| `npm run test:e2e`    | A production build, then Playwright: end-to-end and visual                 |
| `npm run test:watch`  | Vitest in watch mode                                                       |

## What works

Every behaviour below is real state in typed React code and has tests.

- **Canvas.** The camera is placed once, over the frames, inside the area the
  panels leave uncovered, at a zoom no larger than 0.9. Scroll to pan; Control
  or Command and scroll to zoom at the pointer; drag empty canvas to pan; with
  the hand tool, drag anywhere. `Shift+1` fits, `Shift+2` fits the selection,
  `Shift+0` is 100%, `Shift+=` and `Shift+-` zoom. A resize or a panel drag does
  not move the camera.
- **Frames.** A hairline ring that stays half a pixel at any zoom; the accent
  ring at 1.75px when hovered or selected. A title above each frame from a zoom
  of 0.18. Selecting a frame on the canvas or in the Designs list selects it in
  both.
- **Side panels.** Drag a handle, or focus it and use the arrow keys. The left
  panel stays between 200 and 480px, the chat panel between 280 and 800px, and
  neither can come within 12px of the Design/Preview switch. They keep their
  pixel widths when the window changes size.
- **Pages / Designs.** Pages takes what its rows need, up to 40% of the panel.
  Dragging the line between the two fixes the height; neither section goes
  under 72px.
- **Design / Preview.** By click, by arrow keys on the switch, or with `d` and
  `p`. Preview hides both panels and folds the drawing tools out of the toolbar
  on a spring.
- **Hide chrome.** `Ctrl+.` or `Ctrl+\` (Command on macOS) hides the panels and
  the mode band, leaving the canvas.
- **Rail.** Files and Artifacts switch the left panel's view. Artifacts is a
  searchable list.
- **Chat.** The transcript opens at its end and follows new messages until you
  scroll up; a button brings you back. The last prompt you scrolled past stays
  pinned at the top and is pushed out by the next one. The composer sends on
  Enter (Shift+Enter for a new line) and appends your message. Messages can be
  copied. New chat empties the conversation. The model menu chooses a model and
  effort; the usage meter shows how full the context window is.
- **Menus, tooltips, dialogs.** Menus with submenus, keyboard navigation,
  Escape and outside-press dismissal, focus returned to the trigger. Tooltips
  open after 200ms, at once when a neighbour was just open, and close 100ms
  after the pointer leaves.
- **Toolbar previews.** Hovering a toolbar control opens a card that says what
  it does; it follows the pointer between controls on the spring and closes
  140ms after the pointer leaves. A press dismisses it.
- **Keyboard shortcuts list.** Tips, Help > Keyboard shortcuts, or `Ctrl+/`.
- **Reduced motion.** With `prefers-reduced-motion`, springs and entrances land
  in one frame.

## What does not work, on purpose

These controls are in the picture, are named and reachable, are marked
`aria-disabled`, and do nothing. Their features are out of scope
([docs/decisions.md](docs/decisions.md), 7):

- Toolbar: New Browser, Text, Artifact, Image, Start.
- Left panel: New page, New artifact, the branch name.
- Chat: Agent sound, Select an element, the Add menu's items, the Auto
  permission mode, "Connect another agent".
- Main menu: everything except View. Help menu: everything except Keyboard
  shortcuts.

Sending a message appends it to the transcript. **Nothing replies**: there is
no agent.

## Follow-ups

Not built, and not stubbed:

- A real AI agent behind the chat (streaming replies, tool calls, retry).
- Authentication and accounts.
- A database, or any persistence: the data is an in-memory sample that resets
  when the page reloads.
- Live web pages inside frames, and drawing, moving or resizing frames.
- Pages you can add, rename and switch between; artifacts you can create.
- The Electron desktop shell (tabs, settings, updates, window chrome).
- Phone and tablet layouts. Below about 1100px wide the panels crowd the
  canvas; nothing breaks, but it is not designed.
- A light theme.

## Architecture

The plan the code follows is [docs/architecture.md](docs/architecture.md).
In short:

```
DESIGN.md                    every design value
src/
  app/                       the route: layout, page, global stylesheet
  design-system/             generated tokens, the UI SDK theme, base components, icons
  features/
    editor/                  the shell: store, side panels, shortcuts
    rail/                    main menu, view switch, Help
    left-panel/              project header, Pages, Designs, split, Artifacts
    canvas/                  camera, frames, mode switch, toolbar, previews
    chat/                    transcript, pinned prompt, composer, model, usage
  data/                      the data layer: interface, in-memory source, seed
  lib/                       spring, class names, small helpers
tests/e2e, tests/visual      Playwright
scripts/                     token generator, token check, dev aids
```

- **State.** One Zustand store per mounted editor
  ([src/features/editor/store.ts](src/features/editor/store.ts)) holds
  interface state: mode, hidden chrome, left view, panel widths, split, tool,
  selection. The chat has its own. Rules are pure functions beside the
  components that use them (`camera.ts`, `panels.ts`, `page-split.ts`,
  `sticky-plan.ts`, `fold.ts`, `tool-preview.ts`, `spring.ts`), each with a
  unit test.
- **Data.** Components depend on one interface, `EditorDataSource`
  ([src/data/data-source.ts](src/data/data-source.ts)). The only
  implementation is in memory. The server component reads the first snapshot;
  the client talks to the same interface through `DataSourceProvider`.
- **UI SDK.** Interactive parts are [UI SDK](https://ui-sdk.dev) components and
  behaviours: `Resizable`, `Menu`, `Tooltip`, `Popover`, `Dialog`,
  `SegmentedControl`, `Toolbar`, `Toggle`, `Button`, `Textarea`, `Input`,
  `ScrollArea`, `Meter`, `Separator`, `useShortcut`, and `createViewport` for
  the canvas. They are styled from `data-slot` and state attributes.
  [docs/provenance.md](docs/provenance.md) lists which behaviour comes from
  UI SDK and which is ported from Onlook.

## Design system

```
DESIGN.md  →  tokens.css + tokens.ts  →  theme.css  →  base components  →  features
```

1. [DESIGN.md](DESIGN.md) is the source of truth, in Google's
   [design.md](https://github.com/google-labs-code/design.md) format: tokens in
   YAML front matter, rationale in prose. `npm run design:lint` validates it.
2. `npm run tokens:build` parses it with the linter's own parser and writes
   [src/design-system/tokens.css](src/design-system/tokens.css) (custom
   properties) and `tokens.ts` (the numbers behaviour code needs). A unit test
   fails if the committed files are not what `DESIGN.md` generates.
3. [src/design-system/theme.css](src/design-system/theme.css) sets every
   `--ui-*` token of UI SDK's stylesheet from a generated token. A unit test
   fails if one is missing or is a literal.
4. Components use tokens only. `npm run lint` fails on a literal colour, length
   or duration in any stylesheet, and on a colour literal in any component.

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
order, the spring). Regenerate. It appears as `--color-…`, `--font-…`,
`--radius-…`, `--space-…`, `--size-…`, `--layout-…`, `--motion-…`, `--shadow-…`.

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

**An icon:** [src/design-system/icons/index.tsx](src/design-system/icons/index.tsx).
The logo placeholder is `Mark` in the same file.

**A route:** add a folder under `src/app/` as usual in the App Router. The
editor is `src/app/page.tsx`, a server component that loads the snapshot and
renders `EditorShell`.

## Testing strategy

Tests are written before the code they cover.

| Layer      | Where                                                | What it proves                                                                                         |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Static     | `tsc`, ESLint, Prettier, design.md lint, token check | Types hold; no literal values; `DESIGN.md` is valid                                                    |
| Unit       | `src/**/*.test.ts`, `scripts/*.test.ts`              | Each pure rule, with the numbers from Onlook's source; the stores; the data layer; the token generator |
| Component  | `src/**/*.test.tsx` (jsdom)                          | Roles, names, keyboard, focus and callbacks; an agent can find and drive every control                 |
| End to end | `tests/e2e` (Chromium, production build)             | Every behaviour listed above, in a real browser                                                        |
| Visual     | `tests/visual` (Chromium, production build)          | The app against the benchmark screenshots                                                              |

Counts at the time of writing: 243 unit and component tests in 20
files, 84 end-to-end tests, 4 visual tests. `node scripts/dev/mutate.mjs` breaks 14 rules
one at a time and checks that a test fails each time (14 of 14).

### Visual regression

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

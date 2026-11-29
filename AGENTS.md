<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# How we build UI

Read this before changing anything in `src/`. Each rule is enforced by
`npm run lint`, so a change that breaks one fails `npm run verify`.

## The four layers

```
DESIGN.md                      every design value: colours, type, sizes, radii, motion
   │  npm run tokens:build
   ▼
src/design-system/             GENERATED tokens.css (the Tailwind theme) and tokens.ts,
   │                           plus theme.css (UI SDK's --ui-* variables, set from tokens)
   ▼
src/components/ui/             one file per UI SDK component, styled with Tailwind.
   │                           The ONLY place that imports @ui-sdk/*
   ▼
src/features/<feature>/        screens and their logic. Import from @/components/ui
```

A layer uses the layers above it and never the ones below. `src/components/ui`
does not import from `src/features` or `src/data`.

## Rules

1. **Components come from UI SDK.** Before writing a control, look for it in
   `node_modules/@ui-sdk/react/docs/llms.txt` (about 85 components). Use it
   through its wrapper in `src/components/ui`. Hand-write a control only when
   UI SDK has none, and then build it as a UI SDK primitive (see below).
2. **`@ui-sdk/*` is imported only in `src/components/ui`.** Everywhere else
   imports `@/components/ui/<component>`. Icons (`lucide-react`) are imported
   only in `src/components/ui/icon.tsx`.
3. **Styling is Tailwind classes made of tokens.** No CSS Modules, no
   stylesheets beside components, no `style` for static values. The Tailwind
   theme has no defaults: the only names that exist are the ones `DESIGN.md`
   defines, so `p-5`, `bg-red-500` and `text-sm` are not classes here.
4. **A design value is written once, in `DESIGN.md`.** Not `w-[37px]`, not
   `z-10`, not `border` (a built-in 1px). Add the value to `DESIGN.md`, run
   `npm run tokens:build`, and use its name.
5. **Join classes with `cn`** from `@/lib/cn`. A later class replaces an
   earlier one for the same property, which is how `className` overrides a
   wrapper's own classes.
6. **Tests first.** A behaviour gets a failing test before the code:
   a component test next to the component, an end-to-end test in `tests/e2e`.

## Adding a UI SDK component

1. Read its page: `node_modules/@ui-sdk/react/docs/components/<name>.md`.
2. Create `src/components/ui/<name>.tsx`. Import the parts from
   `@ui-sdk/react/<name>` under a `Root` alias and export wrappers **with UI
   SDK's own names** (`Dialog`, `DialogContent`, `DialogTitle`), so its
   documentation applies as written. Re-export parts that only hold state.
3. Each wrapper takes the part's props with a string `className`
   (`Styled<typeof Part>` from `./types`) and renders
   `<PartRoot {...props} className={cn('…the look…', className)} />`.
4. Give the wrapper the look that is the same wherever it is used (a menu's
   surface, a tooltip). Leave out what differs per use (a width, a position):
   the caller passes that in `className`.
5. Anything that is pressed (a button, a toggle, a trigger) takes `variant`
   and `size` and gets its classes from `controlClass` in `./control`, so all
   pressed controls share one look.
6. UI SDK's default stylesheet (`@ui-sdk/core/web.css`) styles every part. A
   wrapper must set, or reset, each property it cares about: a Tailwind class
   always wins over that stylesheet, but a property you leave unset keeps its
   default (a border, a height, tabular figures, a transition delay).
7. Style state with UI SDK's data attributes: `data-pressed:`, `data-open:`,
   `data-disabled:`, `data-highlighted:`, `data-checked:`,
   `data-starting-style:`, `data-ending-style:`.
8. Write a component test for its roles, names and keys where the feature
   uses it.

What is there now: `button` (`Button`, `IconButton`), `toggle` (`Toggle`,
`ToggleGroup`), `menu`, `tooltip`, `popover`, `dialog`, `resizable`,
`segmented-control`, `toolbar`, `scroll-area`, `input`, `textarea`, `meter`,
`separator`, `kbd`, `icon`, and the re-exports `shortcuts`, `primitive`,
`agent`.

## A component UI SDK does not have

Follow the ui-sdk skill at `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`,
search `node_modules/@ui-sdk/react/docs/core.md` by heading, and read
`rendering.md` next to it. Define a primitive with `definePrimitive` and render
it with `usePrimitive` and `usePart`, all imported from
`@/components/ui/primitive`. `src/features/canvas/canvas-primitive.ts` is the
example.

## Styling

| You want                       | Write                                                                                                                                                    |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A colour                       | `bg-panel`, `text-text-primary`, `border-border` (`colors.*`)                                                                                            |
| Text                           | `text-body`, `text-label`, `text-caption` (size, line height and weight together)                                                                        |
| Space or a size                | `p-2`, `gap-1-5`, `size-icon-md`, `h-control-lg`, `w-rail` (`spacing.*`, `spacing.size.*`, `spacing.layout.*` share one scale)                           |
| A radius, a shadow             | `rounded-md`, `shadow-float`                                                                                                                             |
| A border                       | `border-(length:--spacing-border) border-border`, per side `border-e-(length:--spacing-border)`                                                          |
| A transition                   | `transition-[background-color,color] motion-state-change motion-reduce:transition-none` (a `motion-*` utility per `motion.*` token: duration and easing) |
| Opacity, stacking              | `opacity-(--opacity-disabled)`, `z-(--layer-panel)`                                                                                                      |
| Arithmetic on tokens           | `w-[calc(var(--spacing-preview)+var(--spacing-menu))]` (tokens and unitless numbers only)                                                                |
| A focus style                  | `focus-ring:…`, never `focus-visible:…` (see Focus)                                                                                                      |
| A number in behaviour code     | `tokens.layout.rail` from `@/design-system/tokens`                                                                                                       |
| A list of classes used by many | a named constant, in the component or in the feature's `styles.ts`                                                                                       |

`npm run classes:check` reports a class that does not exist or carries a
literal, with the file and line.

## Focus

The focus ring is for keyboard navigation only.

- The ring is drawn only while the person moves focus with Tab or the arrow
  keys. `src/lib/focus-modality.ts` marks the root element
  (`data-modality="keyboard"`), and the `focus-ring:` variant and the global
  ring in `src/app/globals.css` depend on that mark.
- A click never leaves a ring, and neither does a shortcut or Space pressed
  after a click.
- Text fields never show the ring: the caret shows where typing goes.
- A canvas tool chosen with the pointer hands focus back to the canvas, so the
  next key goes to the canvas.
- Do not remove focus styles to hide a ring. Every control must still show the
  ring when reached with Tab; `tests/e2e/focus.spec.ts` checks both.

## One of several is always chosen

Use `ToggleGroup` with `value` and `deselectable={false}` (tools, views), or
`SegmentedControl` when the arrow keys should choose as they move (the mode
switch). A lone controlled `Toggle` that refuses a change must call
`details.cancel()` in `onPressedChange`; ignoring the change makes UI SDK warn.

## Where things go

| What                                                       | Where                                      |
| ---------------------------------------------------------- | ------------------------------------------ |
| A route, the root layout, the global stylesheet            | `src/app/`                                 |
| A styled UI SDK component, an icon                         | `src/components/ui/`                       |
| A screen region, with its store, pure logic and tests      | `src/features/<feature>/`                  |
| Types and the data source                                  | `src/data/`                                |
| A helper with no React and no DOM, used by several features | `src/lib/`                                 |
| A design value                                             | `DESIGN.md`, then `npm run tokens:build`   |
| An end-to-end or visual test                               | `tests/e2e/`, `tests/visual/`              |

## Before you finish

Run `npm run verify`: typecheck, lint (ESLint, Prettier, token and class
checks), `DESIGN.md` lint, unit and component tests, production build,
end-to-end and visual tests. The visual tests compare with the benchmark
screenshots; never replace a benchmark file to make one pass.

More detail: [docs/architecture.md](docs/architecture.md),
[docs/decisions.md](docs/decisions.md), [README.md](README.md).

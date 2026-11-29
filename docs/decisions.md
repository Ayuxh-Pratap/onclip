# Decisions

Each entry is a place where two requirements disagreed, or where a tool could
not do what was asked, and what was chosen. The order of priorities is in
[architecture.md](architecture.md).

## 1. Icons and logo are not the benchmark's

Onlook's `ASSETS.md` states that its icon set (Central Icons, licensed to
Onlook's team by Iconists) and the Onlook name, logo and wordmark are not
covered by the Apache-2.0 licence and may not be reused in another project.

Chosen: Lucide icons (ISC licence) at the same size, stroke weight and colour,
and the onclip play-clip mark (drawn for this repository) in place of the logo. This is a known visual
difference from the benchmark. It is not masked in the visual tests; it is most
of the measured difference.

## 2. UI SDK's theming model is a stylesheet with `--ui-*` tokens

The brief asks for tokens, theming and base components to come from UI SDK.
UI SDK (`@ui-sdk/react` 0.1.0-beta.17) is a library of unstyled behaviours and
components. Its only theming model is the optional `@ui-sdk/core/web.css`
stylesheet, driven by about twenty `--ui-*` custom properties (colours, radius,
spacing unit, font). It has no token pipeline, no theme object and no variants.

Chosen: `DESIGN.md` is the token source. A generator writes the Tailwind theme
from it, and `theme.css` maps its values onto every `--ui-*` token, which is
how UI SDK's docs say to theme it. Values `web.css` has no token for (type
levels, layout sizes, motion) are tokens generated from `DESIGN.md` and used by
the components' Tailwind classes, which sit above `web.css` in the cascade
(decision 11).

## 3. Visual tests run on Windows

The benchmark screenshots were captured in Chromium on Windows. Chromium
rasterises text differently on Linux and macOS, enough to exceed any honest
tolerance. Chosen: the CI workflow runs on `windows-latest`.

## 4. The UI SDK agent skill is read from the package

UI SDK's setup asks for `npx skills@latest add vercel-labs/ui --skill ui-sdk`.
That command was blocked by the environment this repository was built in. The
same skill ships inside the package at
`node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`, which UI SDK's docs name as
the alternative, and `AGENTS.md` points there.

## 5. Panels are kept in pixels on top of a component that keeps shares

UI SDK's `Resizable` stores a layout as percentages of its group, so its panels
grow with the window. The benchmark's panels keep their pixel width when the
window changes size.

Chosen: `Resizable` keeps the handles (pointer, keyboard, ARIA). The store
holds pixel widths; every drag is converted to pixels and stored, and whenever
the group's size or a limit changes the stored widths are written back as
shares (`SidePanels.tsx`, `Sections.tsx`, `lib/share.ts`). Two consequences:
the handles report `aria-valuenow` as a whole percentage, not in pixels as
Onlook's do; and the write-back is done twice, once at once and once on the
next frame, because for the rest of the frame in which its group changed size
`Resizable` still clamps to pixel limits measured against the old size.

## 6. What UI SDK already does is not ported

Where UI SDK ships a behaviour, it is used instead of a port of Onlook's:

- Shortcut matching is `useShortcut`. This repository's registry holds the keys
  and descriptions; there is no matcher of its own to unit-test.
- Tooltip timing is `Tooltip` with `delay` 200 and `closeDelay` 100. UI SDK
  opens the next tooltip at once while one "was open a moment ago"; the length
  of that moment is UI SDK's and cannot be set, so Onlook's 450 ms window is
  not guaranteed to the millisecond. The token `motion.tooltip-warm` records
  the intended value. The end-to-end test asserts the behaviour (instant after
  a neighbour, delayed again after the pointer has been away), not 450.
- Pan and zoom gestures are `createViewport`. Only the mount fit is ported,
  because UI SDK's `fit` takes one padding number and the benchmark needs four.

The spring is the exception: UI SDK has `solveSpring`, but it is parameterised
by response and damping ratio and solved in closed form, while the benchmark's
motion is Onlook's stepped integrator at stiffness 380 and damping 34. The
integrator is ported so the motion is the same.

## 7. Controls whose feature is out of scope are present and inert

The benchmark shows controls for features that are out of scope: drawing tools,
Image, Start, the element picker, agent sound, new page, and most menu items.
Leaving them out would change the picture (priority 2); making them appear to
work would be a pretend feature.

Chosen: they are rendered, named and reachable, marked `aria-disabled`, and do
nothing. On the canvas chrome they keep their full-strength look so the picture
matches; in menus they are dimmed as disabled items are. The README lists every
one.

## 8. Simplifications of things only seen on hover or in a menu

- A toolbar preview card shows the tool's icon on a sketch sheet. Onlook's
  cards hold hand-drawn animated illustrations; those are not reproduced.
- A message shows a Copy action on hover. Onlook also shows Retry, which needs
  an agent.
- The model menu's last item reads "Connect another agent", not the name of a
  third-party product.
- Menu shortcuts are written for the platform (`Ctrl+,` on Windows), as UI SDK
  formats them. The benchmark was captured on macOS and shows `⌘,`.

## 9. The desktop benchmark was captured mid-hover

`tests/visual/benchmark/desktop.png` shows the Help button hovered with its
tooltip open. The visual test puts the pointer on Help before the 1440x900
comparison so the same state is compared. The other two sizes are compared at
rest.

## 10. Tips opens the keyboard shortcuts

In Onlook the Tips pill opens a guided tour, which is out of scope. Here it
opens the list of keyboard shortcuts, which is real and useful, and is also
reachable from Help and with `mod+/`.

## 11. Tailwind classes, not CSS Modules

The first version styled components with CSS Modules: one stylesheet per
feature, token custom properties only. UI SDK's documentation supports both
("you style them with your app's CSS or with Tailwind CSS"), so neither is the
recommended one. The owner asked for Tailwind: styles are read in the
component, in one file, and the `data-*:` variants are how UI SDK's own
examples style state.

Chosen: Tailwind CSS 4. The requirement that a non-token value is a defect is
kept, and is stricter than before:

- `tokens.css`, generated from `DESIGN.md`, is the Tailwind theme and begins
  with `--*: initial`, so Tailwind's default palette, spacing scale and type
  scale do not exist. A class such as `p-5` or `bg-red-500` generates nothing.
- `scripts/check-classes.mjs` loads the real Tailwind setup and fails on any
  class that generates nothing, on a literal in an arbitrary value
  (`w-[37px]`), and on a utility with a number built in (`border`, `z-10`).

Cost: classes that take a token variable are long
(`border-(length:--spacing-border)`), and layouts that depend on the canvas
zoom need `calc()` in arbitrary values. The rewrite was checked by recording
the computed style of every element in 14 states and 30 hover states before
and after (`scripts/dev/style-snapshot.mjs`, `style-diff.mjs`), and by the
visual tests.

Three things changed on purpose, all invisible at rest: every quiet control
now shares the 100ms state-change transition (the Add, Model and usage
buttons had none); the search field, the mode switch and the branch button
lost a corner radius that nothing painted; and UI SDK's stylesheet delays a
button's transitions by 0.3s for its pending state, which the old `transition`
shorthand happened to reset and the `motion-*` utilities now reset on purpose.

## 12. UI SDK is imported in one folder

Features imported UI SDK parts directly and styled them where they were used,
so there was no one place that said which components the app has, and a second
dialog would have repeated the first one's styling.

Chosen: `src/components/ui` holds one file per UI SDK component, exporting
styled parts under UI SDK's own names, and is the only place `@ui-sdk/*` may be
imported (ESLint). This is UI SDK's "Wrap the Parts" pattern. Parts that only
hold state are re-exported as they are. The hooks and the primitive API are
re-exported from `shortcuts.ts`, `primitive.ts` and `agent.ts` so the rule has
no exceptions.

Feature folders stay. `ChatPanel`, `Canvas` and `Rail` are regions with their
own stores and rules, not reusable components, and mixing them with `Button`
would make both harder to find.

## 13. The focus ring is for keyboard navigation only

Browsers match `:focus-visible` on a clicked button as soon as any key is
pressed. In an editor driven by single-key shortcuts that put a ring on a tool
the person had only clicked.

Chosen: the ring is tied to how focus is being moved, not to the browser's
heuristic. `src/lib/focus-modality.ts` marks the root element as `keyboard`
when Tab, an arrow key, Home, End or a page key is pressed, and as `pointer`
on a press of the pointer; the global ring and the `focus-ring:` variant
require the keyboard mark. Text fields never show the ring. A canvas tool
chosen with the pointer hands focus back to the canvas.

Focus indication is not removed: every control still shows the ring when it is
reached with Tab, which the end-to-end tests check. Removing it would have
made the editor unusable from the keyboard.

Also changed: UI SDK's stylesheet adds a box shadow to a focused resize
handle. The handles now show focus with the ring and their line only.

## 14. "One is always chosen" is a ToggleGroup

The tools and the rail's views were separate controlled `Toggle`s that ignored
a press on the one already chosen. UI SDK reports that in development: a
controlled value was asked to change and did not.

Chosen: `ToggleGroup` with `deselectable={false}`, which is the documented way
to say one stays pressed. A frame is still a lone `Toggle`, and refuses to be
unpressed with `details.cancel()`. The arrow keys now move between the two
rail views, as they do in any toggle group.

# Provenance

Where each piece of behaviour came from, and where each asset came from.

## Logic ported from Onlook Studio

Onlook Studio is Apache-2.0 (https://github.com/onlook-dev/onlook). Paths on the
right are under `apps/studio/src/renderer/src/` unless they start with
`packages/`. Each file on the left also names its origin in its first comment.

| This repository                                          | Ported from                                                                             | What                                                                                            |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `src/features/canvas/camera.ts`                          | `canvas/camera.ts`, `canvas/mountFit.ts`, `canvas/frame/geometry.ts`, `layout.ts`       | Resting insets, the camera fit, the zoom bounds, when a frame shows its title                   |
| `src/features/canvas/Frame.tsx` (`RING`)                 | `canvas/frame/FrameRing.tsx`                                                            | A hairline ring that keeps its width at any zoom; 1.75px in the accent when hovered or selected |
| `src/features/editor/panels.ts`                          | `packages/events/src/panels.ts`, `panels/useSwitchClearance.ts`, `canvas/panelCover.ts` | Panel limits and defaults, the mode switch clearance, what the panels cover                     |
| `src/features/editor/useSwitchClearance.ts`              | `panels/useSwitchClearance.ts`                                                          | Measuring the mode switch                                                                       |
| `src/features/editor/store.ts` (selectors)               | `App.tsx`                                                                               | Which panels and bands are hidden in Preview and with the chrome hidden                         |
| `src/features/left-panel/page-split.ts`                  | `sidebar/pageSplit.ts`, `panels/rowGeometry.ts`                                         | The Pages/Designs split: floor, share, hug or fixed                                             |
| `src/lib/spring.ts`, `src/lib/useSpring.ts`              | `canvas/spring.ts`                                                                      | The spring (stiffness 380, damping 34)                                                          |
| `src/features/canvas/fold.ts`                            | `canvas/CanvasToolbar.tsx`                                                              | How a toolbar group folds: width, eased opacity, margin                                         |
| `src/features/canvas/tool-preview.ts`, `ToolPreview.tsx` | `canvas/toolPreview/registry.ts`, `useToolPreview.ts`, `ToolPreviewPopover.tsx`         | Preview card state, order, slide direction, timings and texts                                   |
| `src/features/chat/sticky-plan.ts`, `useStickyPrompt.ts` | `packages/chat-ui/src/useStickyUserMessage.ts`                                          | Which prompt pins, the scrim ramp, the push-out                                                 |
| `src/features/editor/shortcuts.ts`                       | `shortcuts/registry.ts`                                                                 | The keys                                                                                        |
| `src/data/memory/seed.ts`                                | `apps/studio/src/renderer/lab/transcript.ts`, `lab/bridge.ts`                           | The sample project                                                                              |

The fit arithmetic in `camera.ts` is that of `getViewportForBounds` from
`@xyflow/system` (MIT), which Onlook calls.

## Behaviour that comes from UI SDK

Not ported, because UI SDK already does it. Onlook implements these itself or
through another library.

| Behaviour                                          | UI SDK part                       |
| -------------------------------------------------- | --------------------------------- |
| Pan and zoom gestures, zoom keys                   | `createViewport` (`@ui-sdk/core`) |
| Resize handles: pointer, keyboard, ARIA            | `Resizable`                       |
| Menus, submenus, dismissal, focus return           | `Menu`                            |
| Tooltip delay, grouping and hover bridge           | `Tooltip`                         |
| The usage dialog                                   | `Popover`, `Meter`                |
| The transcript following its end, and the way back | `ScrollArea` with `stickToEnd`    |
| Radio group semantics of the mode switch           | `SegmentedControl`                |
| Toolbar roving focus                               | `Toolbar`, `Toggle`               |
| Shortcut matching, text-field rules, modal pause   | `useShortcut`                     |
| The shortcuts dialog                               | `Dialog`                          |

## Assets

| Asset                          | Source                                                                                                                                  | Licence                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Icons                          | `lucide-react`                                                                                                                          | ISC                                                                                             |
| onclip mark                    | Drawn for this repository (`src/components/ui/icon.tsx`, `src/app/icon.svg`, `public/brand/`)                                           | Apache-2.0, with the rest of the code. The onclip name and logo are the project's brand         |
| onclip wordmark lettering      | "onclip" set in Inter SemiBold (`@fontsource/inter` 5.2.5, weight 600) and converted to outlines in `public/brand/onclip-wordmark*.svg` | SIL Open Font License 1.1 (outlined artwork from an OFL font is permitted)                      |
| Inter Variable                 | `@fontsource-variable/inter`                                                                                                            | SIL Open Font License 1.1                                                                       |
| `tests/visual/benchmark/*.png` | Screenshots of Onlook Studio's design lab, taken with the user's clone tool                                                             | Test fixtures. They show Onlook's logo and its licensed icon set as pixels. See the note below. |

Onlook's icons (Central Icons, licensed to Onlook's team) and Onlook's name,
logo and wordmark are not covered by its Apache-2.0 licence (`ASSETS.md` in
its repository) and are not used here.

**Before making this repository public**, decide what to do with
`tests/visual/benchmark/`. The three screenshots are the benchmark the visual
tests compare against, and they contain Onlook's logo and icons as rendered
pixels. Options: keep the repository private, or replace them with screenshots
of this app once its look is accepted (the tests then guard against
regressions rather than measuring distance from Onlook).

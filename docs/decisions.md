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

## 15. The editor at `/` is the onclip video editor

The approved prototype (layout Full width, clips Tinted, media Rows, text Rows,
captions Lines, agent Quiet) replaces Onlook's frame canvas with a player and
a timeline docked under the left panel and the player. The rail, the left
panel, the mode switch, the floating toolbar and the chat stay, with their
looks and behaviours; where the prototype and the app differed, the app won.

Removed with the person's approval: the frame canvas and its camera, the
drawing tools and Start. Kept and reused: the mode switch, the toolbar fold
spring, the toolbar preview cards, tooltips, the side panels. The left panel
still shows Pages, Designs and Artifacts until its video views are built (the
next slice).

## 16. The Onlook visual benchmark is set aside

The benchmark screenshots are of Onlook's frame canvas, which `/` no longer
shows. The person chose to set the test aside rather than keep the old shell
at another route. `tests/visual/benchmark.spec.ts` is skipped with a note and
the images in `tests/visual/benchmark/` are untouched. New benchmarks are
captured from the new UI only after the person approves it by eye.

## 17. The timeline is one primitive whose value is the whole edit

A timeline edit (move, trim, split, duplicate, delete, a new title, the format,
a title moved in the player) is one change to one value, the `Timeline` in
`src/data`, reported through UI SDK's `createChange` with its source. The
timeline is a `definePrimitive` (`timeline`) with that value controlled by the
feature's store and its edits as agent actions (`split`, `move`, `trim`,
`remove`, `select`, `seek`, `setZoom`, `fit`, ...). A person's drag and an
agent's step reach the same change.

Undo and redo are UI SDK's `createHistory`, limited to the timeline and its
`value`, with coalescing off so two drags are two undos. The person chose this
over a history of our own so that `undoSource("agent")` can take back only
what the agent did. The undo button names the edit it would take back, from a
description recorded with each edit.

Clips are UI SDK `Toggle`s, pressed while selected, so they are reachable and
selectable from the keyboard; the pointer drags them.

## 18. Dummy footage is a placeholder, not a drawing

The person chose a plain placeholder over porting the prototype's drawn
scenes: the frame is black and names the shot under the playhead. Titles and
captions are real elements drawn over it, so they can be selected and
dragged. Audio clips show no waveform.

## 19. Edit / Preview, key E

The mode switch says Edit (key E), as in the prototype; it was Design (D).
Its look, underline, motion and the P key are unchanged. In Preview the
timeline steps aside with the panels, and the toolbar's tools fold away on the
same spring that folded Onlook's drawing tools while play and the timecode
unfold in their place.

## 20. Agentation is a development tool

Agentation (PolyForm Shield 1.0.0) is a dev dependency. `src/features/dev/
DevTools.tsx` loads it only when `process.env.NODE_ENV` is `development`, so a
production build drops the import; a unit test checks that nothing renders
outside development and an end-to-end test checks that the production page
loads no part of it. Its MCP server is not set up: the person said not now.

## 21. No floating toolbar; the dock bar holds the controls

The person found the floating toolbar over the player in the way. It is gone.
The dock bar now holds the transport and the timecode, undo and redo, the
timeline tools (Select, Cut, Pan, also on V, B and H) and the clip edits on the
left, and loop, snap and zoom on the right. The timecode is never in the
middle. Adding a title, captions and media moves to the left panel's views in
slice 2 (a title is still added with T). The toolbar's preview cards and fold
went with it.

## 22. Export is a dialog

Export sits beside the Edit/Preview switch and opens a dialog over the editor,
which dims and blurs behind it (the person chose a dialog over a page of its
own). It offers the format and the resolution and estimates the file; its
Export button is present and does nothing until rendering is built. Edit and
Preview stay the only modes.

## 23. The layout the person chose

The person compared variants in the app behind a development-only switch, chose,
and the switch and the other variants are gone. Chosen on 2026-11-30:

- The dock bar: the timecode, undo and redo, the tools and the clip edits at the
  start; go to start, play and go to end in the middle; loop, snap, zoom, fit
  and the timeline's width at the end.
- The tracks as their kinds' icons in their colours, each with a small + that
  adds to the track, with no lines around them, as the VN editor shows them.
  Mute (or Hide) and Lock are in a menu on the icon (right-click or Shift+F10).
- Regular track height, and the panel's background for the timeline.
- The timeline's width is the person's to set, with a button at the end of the
  dock bar: between the left panel and the chat (the default, with both panels
  at full height), under the left panel too, or under the chat too. A panel the
  timeline runs under stops where it begins.

## 24. The timeline behaves like an editor's

The wheel moves through time and, with Shift, Control or Command, zooms around
the pointer; a sideways trackpad swipe scrolls as it is. The pan hand moves the
tracks up and down only, and selects nothing. H works as in Premiere and Final
Cut: a tap chooses the pan tool, holding it pans until it is let go and then
the tool before comes back. The playhead's head drags. A press or drag on the
ruler or on an empty part of a lane scrubs, and a drag near either edge of the
view scrolls it. The ruler reaches across the whole view, and its line and marks
are quieter than the times on it. Where the content runs past the view's left
or right edge it fades out, so clips slide away under the track icons. Nothing
on the timeline selects text. Fit fills the view with the whole video, and a
second press goes back to the zoom before.

## 25. No native scrollbars

Native scrollbars are hidden everywhere (`app/globals.css`). A scrolling region
draws its own thin scrollbar with UI SDK's `ScrollAreaScrollbar` and
`ScrollAreaThumb` (the transcript, the timeline lanes).

## 26. Each track's + offers what can go on it

Superseded by 27: the + now opens the track's view in the left panel.

A press on a track's icon opens a menu of what can be added there; a
right-click (or Shift+F10) opens Mute (or Hide) and Lock. The top track is
Overlays: what is laid over the main video. Its + offers Text, Photo, Video and
Element; Text adds a title now, and the others are shown, disabled, until the
left panel's Media view (slice 2) lets the person pick the file or element.
Video's + offers video from media (slice 2) and a Blank: a stretch of plain
colour (`BlankClip` in `src/data/types.ts`) whose length the person types, added
at the playhead. Voiceover and Music offer their media (and recording a
voiceover), all in slice 2. Captions offers generating them (slice 3).

## 27. The left panel is the control panel

The rail has six views: Media, Overlays, Video, Voiceover, Music and Captions
(voiceover and music stay apart: a recording and background music are
different things). A track's + in the timeline opens its view; the menu it
used to open is gone. A track's view is, top to bottom: what can be added
(a press adds at the playhead, a drag drops on the timeline where it is let
go), the clips on the track (a press selects one and moves the playhead to
it), and the track's switches (Mute or Hide, Lock, and the level for a track
with sound). The switches and the right-click menu on the track's icon change
the same setting in the timeline (`Timeline.tracks`), so they always agree,
undo together, and save. Inspect is not on the rail: it opens by itself when
a clip or a caption line is selected, and its × (or a press on the rail) goes
back to the view. Every field in Inspect commits once (Enter, leaving the
field, the end of a drag) as one undoable edit through the timeline primitive,
with a description for the undo label. The project header holds the name
(typed over and stored through `EditorDataSource.renameProject`), the
format ("16:9 · 0:30 · 30 fps") and Share. Pages, Designs, Artifacts, the
branch name and Tips are gone.

## 28. Several clips are selected as a list

The selection is `{ kind: 'clip', ids }` or one caption line. Shift and a
click add or take away a clip; Shift and a drag on an empty part of a lane
draw a box (a plain drag there still scrubs, as before). Dragging one of
several selected clips moves them together, kept apart as they were, and they
stop where any of them would meet a clip that is not moving, or the start.
Delete, duplicate, ripple delete, cut, copy and nudge act on all of them.

## 29. Nudges, ripple delete, copy and paste

Alt and an arrow move the selected clips a frame, with Shift a second; each
press is its own undo, and clips on a locked track stay. Shift+Delete deletes
and closes the gap on each clip's own track only; the other tracks stay, so a
voiceover does not slide under different shots. Copy, cut and paste keep their
clipboard in the timeline store, not the system clipboard; a paste lands at the
playhead on the copies' own tracks, keeping their spacing, in the first free
room, and the pasted clips are selected. When text is chosen on the page,
Control+C copies the text instead.

## 30. Markers and J/K/L

M adds a marker at the playhead (not within a frame of another); Shift+M and
Alt+M go to the next and the one before. A press on a marker moves the playhead
to it, a drag moves it, a right-click renames or deletes it. Markers are part
of the timeline's value, so they undo and save. L plays forward, and again at
2× and 4×; J the same backward; K stops; K held with J or L steps a frame.
Space still plays and pauses at 1×.

## 31. A clip moves to a track that takes its kind

Dragging a clip up or down moves it to the lane under the pointer when that
track takes it: Voiceover and Music, and Video and Overlays (a shot laid over
the video becomes an overlay clip, and back). Anywhere else it stays on its
track. It lands in the first free room from where it was dropped.

## 32. Caption generation, Share and import are simulated or inert

Generate in the Captions view and Copy link in Share are shown, and disabled,
until slice 3 brings the transcription and the link. Import brings in two
sample files with progress, which runs on while the person edits, then stores
them through `EditorDataSource.importMedia`.

## 33. The media is a list or a grid, and Add takes any file

The Media view's header holds a List / Grid switch and one Add media button,
which takes footage, photos and audio alike (sample files for now). The list
shows each file's kind, name and length; the grid shows a card with a picture
of the file (a placeholder with its kind until real media brings thumbnails)
and its length on it, the name under it. The choice is the editor's
(`mediaLayout`), so it holds while the person moves between views.

## 34. The video is the base layer; Overlays is what is laid over it

Supersedes the Add lists of 27. The Video track holds the shots: its view
offers Video (a chooser of the project's footage, and Upload from your
computer) and Blank. Overlays holds what is laid over them: its view offers
three tiles, Text (a plain text at the playhead), Media (a chooser of the
project's photos and footage, and Upload from your computer) and Shape (a menu
of Rectangle, Circle, Arrow and Line). Neither view lists every file any more.
An upload is the simulated import: the files join the media and are added
where the chooser adds. Each row of "On this track" has an icon for what it is
(text, photo, footage, shape, blank, voiceover, music). Dragging a clip between
Video and Overlays (31) stays.

## 35. A text's style is its kind of text, chosen in Inspect

Title, Lower third, Caption and Quote are not separate things to add: Add text
adds a plain text, and Inspect's Style gives it the size, weight, place and
entrance of the chosen style, keeping its words, font and colour, as one
undoable edit.

## 36. The dock bar gives way when it is narrow

Play stays centred while both sides of the bar fit around it
(`layout.dock-bar-centred`). Narrower, play follows the start group; narrower
still (`layout.dock-bar-zoom-slider`), the zoom slider and its − and + are
hidden; Fit, the keys and Shift with the wheel still zoom. At 1280 by 800, with
the timeline between the panels, everything then fits.

## 37. A change in Inspect plays the clip again

Each change committed in Inspect (a field, a style, an entrance) moves the
playhead to the clip's start and plays it once, stopping at its end, so the
change shows at once without finding the clip again. Any play, pause or move of
the playhead by the person ends the replay.

## 38. Each clip says what it is

A clip on Overlays shows an icon for what it is (T for a text, a picture for a
photo, film for footage, shapes for a shape) and keeps the track's colour. The
rows of "On this track" show the same icons, without colour. Inspect names the
kind of a clip that has no words (Kind: Blank, Shape, Photo...), with its
source length when it has one.

## 39. Replay on change can be switched off

The dock bar's Replay on change switch (on at first) turns off the replay of
37, for tweaking a long clip without it playing each time. It sits with Loop
and Snap, in the timeline store (`replayOnChange`).

## 40. Markers are chosen like clips

A press on a marker moves the playhead to it and chooses it
(`{ kind: 'marker', id }`): Alt and an arrow nudge it a frame, with Shift a
second, Delete takes it away, each one undoable edit. Inspect shows its name and
time to type.

## 41. Start and length are typed in Inspect

Timing has Start and Length in seconds, each one undoable edit through the
same move and trim as a drag, so the same limits hold (a clip stops at its
neighbours and at its file's length).

## 42. A shape has a colour

A shape starts in the design's primary text colour and Inspect's Layout
offers Colour, as a blank's Fill does. A photo or a video laid over has none.

## 43. Files in use are marked, and deleting one warns

In the Media view a dot marks each file a clip on the timeline uses. A
right-click offers Delete from media: a file no clip uses goes at once; for one
in use a warning says how many clips use it, and confirming takes those clips
out as one undoable edit. The file is stored as removed through
`EditorDataSource.removeMedia`; in the session it stays known, so a clip that
undo brings back still has its name, but the media no longer offers it.

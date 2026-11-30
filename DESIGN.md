---
version: alpha
name: onclip
description: >-
  The design system of onclip: a dense, dark, desktop workspace.
  Every value in the app comes from this file. src/design-system/tokens.css and
  tokens.ts are generated from it; do not edit them by hand.
colors:
  primary: '#00deba'
  on-primary: '#000000'
  primary-tint: 'rgba(0, 222, 186, 0.12)'
  ground: '#262626'
  panel: '#060606'
  scrim: 'rgba(0, 0, 0, 0.85)'
  black: '#000000'
  border: '#494949'
  hairline: 'rgba(255, 255, 255, 0.11)'
  inverse: '#ffffff'
  on-inverse: '#000000'
  surface:
    card: '#1f1f1f'
    bubble: '#1a1a1a'
    raised: '#333333'
    sketch: '#2a2a2a'
  text:
    primary: '#ffffff'
    secondary: '#acacac'
    tertiary: '#929292'
    muted: '#606060'
  fill:
    hover: 'rgba(255, 255, 255, 0.055)'
    selected: 'rgba(255, 255, 255, 0.11)'
    pressed: 'rgba(255, 255, 255, 0.15)'
    key: 'rgba(255, 255, 255, 0.12)'
  shadow: 'rgba(0, 0, 0, 0.5)'
  danger: '#ff8ba7'
  kind:
    text: '#a593ff'
    caption: '#5fb2ff'
    voice: '#ff9f6b'
    music: '#f2cf5b'
    text-fill: 'rgba(165, 147, 255, 0.2)'
    caption-fill: 'rgba(95, 178, 255, 0.2)'
    voice-fill: 'rgba(255, 159, 107, 0.2)'
    music-fill: 'rgba(242, 207, 91, 0.2)'
    text-edge: 'rgba(165, 147, 255, 0.55)'
    caption-edge: 'rgba(95, 178, 255, 0.55)'
    voice-edge: 'rgba(255, 159, 107, 0.55)'
    music-edge: 'rgba(242, 207, 91, 0.55)'
  player:
    frame: '#000000'
    title-box: 'rgba(0, 0, 0, 0.55)'
typography:
  body:
    fontFamily: Inter Variable
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  body-strong:
    fontFamily: Inter Variable
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
  composer:
    fontFamily: Inter Variable
    fontSize: 13px
    fontWeight: 400
    lineHeight: 22px
  supporting:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 400
    lineHeight: 20px
  row:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 400
    lineHeight: 15px
  label:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 500
    lineHeight: 15px
  hint:
    fontFamily: Inter Variable
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
  caption:
    fontFamily: Inter Variable
    fontSize: 10px
    fontWeight: 400
    lineHeight: 12px
  key:
    fontFamily: Inter Variable
    fontSize: 10px
    fontWeight: 500
    lineHeight: 16px
  preview-title:
    fontFamily: Inter Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 17px
  code:
    fontFamily: ui-monospace
    fontSize: 12px
    fontWeight: 400
    lineHeight: 20px
rounded:
  xs: 2px
  sm: 4px
  md: 8px
  lg: 18px
  full: 9999px
spacing:
  unit: 4px
  '0-5': 2px
  '0-75': 3px
  '1': 4px
  '1-5': 6px
  '2': 8px
  '2-25': 9px
  '2-5': 10px
  '3': 12px
  '3-5': 14px
  '4': 16px
  '4-5': 18px
  '6': 24px
  '13': 52px
  size:
    hairline: 0.5px
    border: 1px
    ring: 1.75px
    rule: 2px
    bar: 3px
    dot: 6px
    icon-xs: 13px
    icon-sm: 14px
    icon-md: 16px
    icon-lg: 18px
    icon-xl: 20px
    control-sm: 24px
    control-md: 28px
    control-lg: 32px
    pill: 36px
    run: 122px
    handle: 16px
    menu: 170px
    usage: 218px
    preview: 264px
    preview-art-width: 112px
    preview-art-height: 80px
    preview-rise: 6px
    trim-zone: 6px
    playhead-head-width: 9px
    playhead-head-height: 11px
    timecode: 128px
    zoom-slider: 72px
    scrollbar: 6px
    switch-width: 26px
    switch-height: 16px
    switch-thumb: 12px
    switch-travel: 10px
    prop-label: 68px
    swatch: 14px
    progress: 3px
    thumb: 60px
    chooser: 248px
  layout:
    rail: 60px
    sidebar: 259px
    sidebar-min: 200px
    sidebar-max: 480px
    chat: 307px
    chat-min: 280px
    chat-max: 800px
    top-bar: 36px
    mode-band: 56px
    panel-header: 42px
    project-header: 66.5px
    section-header: 44px
    row: 31px
    fit-margin: 48px
    clearance-gap: 12px
    section-floor: 72px
    toolbar-inset: 16px
    pin-top: 8px
    pin-gap: 8px
    pin-ramp: 40px
    frame-title-gap: 8px
    preview-slide: 28px
    preview-blur: 4px
    pages-share: 0.4
    bubble-share: 0.93
    composer-field: 80px
    pin-fade: 48px
    zoom-min: 0.05
    zoom-max: 4
    zoom-fit-max: 0.9
    frame-title-min-zoom: 0.18
    dock: 252px
    dock-min: 160px
    dock-max: 440px
    dock-bar: 38px
    dock-bar-centred: 900px
    dock-bar-zoom-slider: 770px
    shortcuts: 760px
    track-header: 112px
    lane: 32px
    track-header-compact: 36px
    export-panel: 360px
    ruler: 22px
    stage-inset: 24px
    frame-chrome: 22px
    snap-distance: 8px
    follow-margin: 60px
    edge-fade: 24px
    timeline-tail: 200px
    timeline-zoom: 30
    timeline-zoom-min: 8
    timeline-zoom-max: 140
    timeline-zoom-step: 1.25
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  tooltip-enter:
    duration: 165ms
    delay: 200ms
    timingFunction: cubic-bezier(0.24, 1, 0.4, 1)
  tooltip-exit:
    duration: 100ms
    delay: 100ms
    timingFunction: ease-out
  tooltip-warm:
    duration: 0ms
    delay: 450ms
    timingFunction: linear
  surface-enter:
    duration: 165ms
    delay: 0ms
    timingFunction: cubic-bezier(0.24, 1, 0.4, 1)
  surface-exit:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-in
  preview-close:
    duration: 0ms
    delay: 140ms
    timingFunction: linear
  preview-reset:
    duration: 0ms
    delay: 600ms
    timingFunction: linear
extensions:
  spring:
    stiffness: 380
    damping: 34
    rest: 0.002
  opacity:
    disabled: 0.5
    drag: 0.8
    hidden: 0
  scale:
    pop: 0.95
  stroke:
    icon: 1.5
  layer:
    canvas: 0
    band-ground: 1
    band: 2
    panel: 3
    float: 4
    prompt: 2
    prompt-pinned: 1
  elevation:
    float: 0 4px 10px 0 {colors.shadow}
    dialog: 0 8px 20px 0 {colors.shadow}
components:
  page:
    backgroundColor: '{colors.ground}'
    textColor: '{colors.text.primary}'
    typography: '{typography.body}'
  panel:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.primary}'
    width: '{spacing.layout.sidebar}'
  panel-header:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.primary}'
    typography: '{typography.body-strong}'
    height: '{spacing.layout.panel-header}'
  section-title:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.primary}'
    typography: '{typography.label}'
  supporting-text:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.secondary}'
    typography: '{typography.supporting}'
  timestamp:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.muted}'
    typography: '{typography.supporting}'
  rail-label:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.secondary}'
    typography: '{typography.caption}'
  icon-button:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.tertiary}'
    rounded: '{rounded.sm}'
    size: '{spacing.size.control-lg}'
  icon-button-hover:
    backgroundColor: '{colors.fill.hover}'
  icon-button-pressed:
    backgroundColor: '{colors.fill.pressed}'
  list-row:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.tertiary}'
    typography: '{typography.row}'
    rounded: '{rounded.sm}'
    padding: '{spacing.1-5}'
  list-row-selected:
    backgroundColor: '{colors.fill.selected}'
  button-primary:
    backgroundColor: '{colors.inverse}'
    textColor: '{colors.on-inverse}'
    typography: '{typography.body-strong}'
    rounded: '{rounded.sm}'
    height: '{spacing.size.control-lg}'
  button-pill:
    backgroundColor: '{colors.surface.raised}'
    textColor: '{colors.text.primary}'
    typography: '{typography.body-strong}'
    rounded: '{rounded.full}'
    height: '{spacing.size.pill}'
  mode-option:
    backgroundColor: '{colors.ground}'
    textColor: '{colors.text.tertiary}'
    typography: '{typography.body-strong}'
  mode-option-selected:
    backgroundColor: '{colors.ground}'
    textColor: '{colors.text.primary}'
  menu:
    backgroundColor: '{colors.scrim}'
    textColor: '{colors.text.secondary}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '{spacing.1}'
    width: '{spacing.size.menu}'
  menu-item-highlighted:
    backgroundColor: '{colors.fill.hover}'
  tooltip:
    backgroundColor: '{colors.surface.card}'
    textColor: '{colors.text.primary}'
    typography: '{typography.hint}'
    rounded: '{rounded.sm}'
  popover:
    backgroundColor: '{colors.surface.card}'
    textColor: '{colors.text.primary}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    width: '{spacing.size.usage}'
  message-user:
    backgroundColor: '{colors.surface.bubble}'
    textColor: '{colors.text.tertiary}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '{spacing.2}'
  message-assistant:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.primary}'
    typography: '{typography.body}'
  composer:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.primary}'
    typography: '{typography.composer}'
    padding: '{spacing.3}'
  frame:
    backgroundColor: '{colors.surface.card}'
    textColor: '{colors.text.secondary}'
    typography: '{typography.label}'
  frame-selected:
    backgroundColor: '{colors.surface.card}'
    textColor: '{colors.primary}'
  toolbar:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.text.tertiary}'
    rounded: '{rounded.md}'
    padding: '{spacing.1}'
  tool-preview:
    backgroundColor: '{colors.scrim}'
    textColor: '{colors.text.primary}'
    typography: '{typography.preview-title}'
    rounded: '{rounded.lg}'
    width: '{spacing.size.preview}'
  tool-preview-art:
    backgroundColor: '{colors.surface.sketch}'
    textColor: '{colors.primary}'
  key-cap:
    backgroundColor: '{colors.fill.key}'
    typography: '{typography.key}'
    rounded: '{rounded.xs}'
  accent-action:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
  sticky-scrim:
    backgroundColor: '{colors.black}'
    textColor: '{colors.text.primary}'
  error-text:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.danger}'
  code:
    backgroundColor: '{colors.surface.bubble}'
    textColor: '{colors.text.primary}'
    typography: '{typography.code}'
  cast-shadow:
    backgroundColor: '{colors.shadow}'
  divider:
    backgroundColor: '{colors.border}'
    height: '{spacing.size.border}'
  divider-soft:
    backgroundColor: '{colors.hairline}'
    height: '{spacing.size.hairline}'
  clip-text:
    backgroundColor: '{colors.kind.text-fill}'
    rounded: '{rounded.sm}'
  clip-caption:
    backgroundColor: '{colors.kind.caption-fill}'
    rounded: '{rounded.sm}'
  clip-voice:
    backgroundColor: '{colors.kind.voice-fill}'
    rounded: '{rounded.sm}'
  clip-music:
    backgroundColor: '{colors.kind.music-fill}'
    rounded: '{rounded.sm}'
  clip-text-edge:
    backgroundColor: '{colors.kind.text-edge}'
  clip-caption-edge:
    backgroundColor: '{colors.kind.caption-edge}'
  clip-voice-edge:
    backgroundColor: '{colors.kind.voice-edge}'
  clip-music-edge:
    backgroundColor: '{colors.kind.music-edge}'
  track-text:
    backgroundColor: '{colors.kind.text}'
    size: '{spacing.size.dot}'
  track-caption:
    backgroundColor: '{colors.kind.caption}'
    size: '{spacing.size.dot}'
  track-voice:
    backgroundColor: '{colors.kind.voice}'
    size: '{spacing.size.dot}'
  track-music:
    backgroundColor: '{colors.kind.music}'
    size: '{spacing.size.dot}'
  player-frame:
    backgroundColor: '{colors.player.frame}'
    textColor: '{colors.text.primary}'
  player-title-box:
    backgroundColor: '{colors.player.title-box}'
    rounded: '{rounded.sm}'
---

# onclip

## Overview

A professional design tool's workspace: dark, dense and quiet. The canvas is
the subject; everything else recedes. Panels are near-black slabs laid over a
charcoal ground, separated by one-pixel lines rather than shadows. Text is
small (13px) and white on black; secondary information steps down through three
greys instead of changing size. There is one accent, a teal, and it appears
only where the user's attention already is: a selected or hovered frame.

The interface is for a desktop window of 1280 pixels or wider. It has no light
theme.

## Colors

The palette is neutral greys on two surfaces, plus one accent.

- **Primary (`#00deba`):** the teal accent. Used for the ring around a hovered
  or selected frame and nothing else. It is never a background for text larger
  than a keycap.
- **Ground (`#262626`):** the canvas and the page behind everything.
- **Panel (`#060606`):** the rail, both side panels and the toolbar. It is the
  ground seen through an 85% black scrim; `scrim` is that same black for
  surfaces that float over changing content, such as menus.
- **Surfaces:** `surface.card` is a frame on the canvas, a tooltip and a
  popover. `surface.bubble` is a user's message. `surface.raised` is a pill
  button resting on a panel. `surface.sketch` is the paper inside a toolbar
  preview's drawing.
- **Clip kinds:** each kind of clip on the timeline has one colour: titles
  `kind.text` (`#a593ff`), captions `kind.caption` (`#5fb2ff`), voiceover
  `kind.voice` (`#ff9f6b`), music `kind.music` (`#f2cf5b`). Video stays grey.
  A clip is tinted with its colour at 20% (`kind.*-fill`) and edged at 55%
  (`kind.*-edge`). These colours mark kinds only; they are never an accent.
- **Player:** the video frame is `player.frame` (black); a boxed title sits
  on `player.title-box`.
- **Text:** `text.primary` for content, `text.secondary` for supporting labels
  and menu items, `text.tertiary` for idle icons, idle rows and a user's own
  message, `text.muted` for timestamps and placeholders.
- **Fills:** translucent white laid over a surface to show state:
  `fill.hover`, `fill.selected` (the current page), `fill.pressed` (a pressed
  tool or rail button), `fill.key` (a keycap).
- **Lines:** `border` separates regions and outlines floating surfaces.
  `hairline` separates groups inside a menu.
- **Inverse (`#ffffff` on `#000000`):** the one primary button, Export, and the play button.
- **Danger (`#ff8ba7`):** error text and invalid fields.

`text.muted` on `panel` measures 3.2:1 and is used only for timestamps
and placeholder text, which repeat information available elsewhere.

## Typography

One family, Inter Variable, at four sizes. Hierarchy comes from weight and
colour, not size.

- **body / body-strong (13px, 20px line):** messages, menu items, the project
  name, button labels. Strong (500) marks a title or a control's own label.
- **composer (13px, 22px line):** the message field, slightly looser.
- **supporting (12px, 20px line):** the branch name, timestamps, shortcuts in a
  menu.
- **row / label (12px, 15px line):** list rows (400) and section titles (500).
- **hint (12px, 18px line):** tooltips.
- **caption (10px, 12px line):** the labels under rail buttons.
- **key (10px, 500):** keycaps.
- **preview-title (14px):** the name in a toolbar preview card.
- **code (12px, monospace):** code inside a message.

## Layout

A full-window ground with everything else laid over it. Panels cover the
ground; they do not shrink it. The player sits in the part of the ground the
panels and the timeline leave uncovered, and fits its frame there.

The timeline is a dock along the bottom. It runs from the rail to the chat
panel, under the left panel and the player; the rail and the chat stay full
height. It opens 252px tall and may be dragged between 160 and 440px. Its bar
is 38px, its ruler 22px, each track 32px, and the track names take 112px. One
second is 30px wide at the opening zoom, and the zoom runs from 8 to 140px per
second in steps of 1.25. A dragged clip snaps to an edge within 8px.

Spacing is a 2-pixel grid, named by multiples of 4px (`spacing.1` is 4px,
`spacing.0-5` is 2px). `spacing.size` holds the sizes of things: a control is
24, 28 or 32px square, an icon 14 to 20px. `spacing.layout` holds the frame of
the window:

- The rail is 60px. The left panel opens at 259px and may be dragged between
  200 and 480px; the chat panel opens at 307px and may be dragged between 280
  and 800px. Neither may come within 12px of the Edit/Preview switch.
- The mode band is 56px tall; a panel's header is 42px, so one line runs the
  width of the window.
- The canvas fits its frames into the area the panels leave uncovered, keeping
  a 48px margin, at a zoom no larger than 0.9.
- The Pages list takes what its rows need, up to 40% of the panel, and never
  less than 72px; the Designs list takes the rest.
- A frame shows its title only at a zoom of 0.18 or more.

## Scrollbars

No native scrollbar shows anywhere. A scrolling region draws its own: a 6px
track laid over the edge of the content, with a rounded `fill.pressed` thumb
that lifts to `text.muted` under the pointer. It shows while the pointer is
over the region or while it scrolls.

## Elevation & Depth

Depth is tonal. Panels are darker than the ground, cards slightly darker than
the ground, and a one-pixel `border` marks every edge. Only surfaces that float
over the canvas or over a panel cast a shadow: the toolbar, menus, tooltips and
pill buttons use `elevation.float`; a popover uses `elevation.dialog`. Stacking
order is fixed by `layer`: canvas, mode band, panels, floating surfaces.

## Shapes

Small radii. Controls and rows are `rounded.sm` (4px). Floating surfaces and
message bubbles are `rounded.md` (8px). A toolbar preview card is `rounded.lg`
(18px). Pills and round buttons are `rounded.full`. Frames on the canvas are
square.

## Motion & Micro-interaction

Motion is short and physical, and nothing loops.

- State changes on a control (hover, pressed) take 100ms.
- A tooltip waits 200ms, then enters in 165ms on a decelerating curve. Within
  450ms of another tooltip closing it opens at once, with no entrance. It
  leaves 100ms after the pointer does, so the pointer can cross a gap.
- Motion that follows the hand or can be reversed mid-way runs on a spring
  (stiffness 380, damping 34), not a timed curve, so a quick reversal keeps its
  momentum.
- With `prefers-reduced-motion`, springs and entrances are skipped: every
  change lands in one frame.

## Focus

Focus is shown to someone using the keyboard and to no one else.

- The focus ring is a 2px `primary` outline, 1px off the control. It is drawn
  only while focus is being moved with Tab or the arrow keys.
- A click leaves no ring, and neither does a shortcut or Space pressed after a
  click.
- A text field shows no ring: its caret shows where typing goes.
- A frame shows keyboard focus the way it shows selection, with its `primary`
  ring, and no outline.
- Choosing a canvas tool with the pointer returns focus to the canvas, so the
  next key acts on the canvas.

## Voice & Content Strategy

- **Tone of voice:** plain and brief. Labels name the thing; they do not sell
  it.
- **Capitalization:** sentence case for labels, tooltips and menu items.
- **Button and action labels:** one or two words naming the outcome: "Export",
  "New page", "New chat".
- **Empty, loading and error states:** say what belongs here and how to add it.
- **Numbers and units:** durations as seconds with one decimal ("14.0s");
  token counts rounded to thousands ("81k of 200k").

## Components

Base components live in `src/components/ui`: UI SDK components, styled with
Tailwind classes made of the tokens above.

- **Icon button:** a 32px square (28px in a header, 24px on a message), icon
  in `text.tertiary`. Hover lays `fill.hover` over it and lifts the icon to
  `text.primary`; a pressed toggle keeps `fill.pressed`.
- **List row:** 12px text, 6px padding, `rounded.sm`. Idle rows are
  `text.tertiary`; the selected row is `text.primary` on `fill.selected`.
- **Primary button:** `inverse` with `on-inverse` text, 32px tall. One per
  screen.
- **Pill button:** `surface.raised`, 36px tall, with a shadow.
- **Menu:** `scrim` with a `border`, `rounded.md`, 4px padding, 170px wide.
  Items are 32px tall in `text.secondary`; the highlighted item takes
  `fill.hover` and `text.primary`. Shortcuts sit at the trailing edge in
  `text.tertiary`.
- **Tooltip:** `surface.card` with a `border`, `rounded.sm`, 12px text.
- **Popover:** `surface.card` with a `border`, `rounded.md`.
- **Message:** a user's message is a `surface.bubble` block in `text.tertiary`
  aligned to the trailing edge; the assistant's reply is plain `text.primary`
  on the panel.
- **Frame:** a `surface.card` rectangle with a hairline `border` ring that
  stays half a pixel wide at any zoom. Hovered or selected, the ring is
  `primary` at 1.75px.
- **Toolbar:** a `panel` bar with a `border`, `rounded.md` and a shadow,
  holding 32px controls 4px apart.
- **Key cap:** `fill.key` with a 2px lower edge in `text.muted`.

## Do's and Don'ts

- Do take every colour, size, radius and duration from this file. A literal
  value in a component is a defect, and `npm run lint` rejects it.
- Do separate regions with a one-pixel `border`, not a shadow.
- Do keep `primary` for the frame the user is pointing at or has selected.
- Don't add a second accent colour or a second typeface.
- Don't resize the canvas when a panel opens, closes or is dragged.
- Don't animate layout with timed curves where the spring is specified.

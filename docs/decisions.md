# Decisions

Each entry is a place where two requirements disagreed, or where a tool could
not do what was asked, and what was chosen.

## 1. Icons and logo are not the benchmark's

Onlook's `ASSETS.md` states that its icon set (Central Icons, licensed to
Onlook's team by Iconists) and the Onlook name, logo and wordmark are not
covered by the Apache-2.0 licence and may not be reused in another project.

Chosen: Lucide icons (ISC licence) at the same size, stroke weight and colour,
and a neutral placeholder mark in place of the logo. This is a known visual
difference from the benchmark. It is not masked in the visual tests; it is part
of the measured difference.

## 2. UI SDK's theming model is a stylesheet with `--ui-*` tokens

The brief asks for tokens, theming and base components to come from UI SDK.
UI SDK (`@ui-sdk/react` 0.1.0-beta.17) is a library of unstyled behaviours and
components. Its only theming model is the optional `@ui-sdk/core/web.css`
stylesheet, driven by about twenty `--ui-*` custom properties (colours, radius,
spacing unit, font). It has no token pipeline, no theme object and no variants.

Chosen: `DESIGN.md` is the token source. A generator writes CSS custom
properties from it, and `theme.css` maps them onto every `--ui-*` token, which
is how UI SDK's docs say to theme it. Values `web.css` has no token for (type
levels, the panel scrim, layout sizes) are plain tokens generated from
`DESIGN.md` and used by the components' own styles.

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

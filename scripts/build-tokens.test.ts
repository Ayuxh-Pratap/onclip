import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildTokens } from './build-tokens.mjs';

const root = resolve(__dirname, '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8').replace(/\r\n/g, '\n');
const design = read('DESIGN.md');

describe('buildTokens', () => {
  const built = buildTokens(design);

  it('writes colours as custom properties, keeping alpha', () => {
    expect(built.css).toContain('--color-panel: #060606;');
    expect(built.css).toContain('--color-text-secondary: #acacac;');
    expect(built.css).toContain('--color-fill-pressed: rgb(255 255 255 / 0.15);');
  });

  it('is a Tailwind theme with no Tailwind defaults left in it', () => {
    const theme = /@theme static \{([\s\S]*?)\n\}/.exec(built.css)?.[1] ?? '';
    expect(theme).toContain('--*: initial;');
    // The reset comes first, so it clears the defaults and not the tokens.
    expect(theme.indexOf('--*: initial;')).toBeLessThan(theme.indexOf('--color-'));
    expect(theme).toContain('--color-panel: #060606;');
  });

  it('writes a type level as a size with its line height and weight: `text-body`', () => {
    expect(built.css).toContain('--text-body: 13px;');
    expect(built.css).toContain('--text-body--line-height: 20px;');
    expect(built.css).toContain('--text-body--font-weight: 400;');
    expect(built.css).toContain('--text-label--font-weight: 500;');
    expect(built.css).toContain('--font-sans: "Inter Variable",');
    expect(built.css).toContain('--font-mono: ui-monospace,');
  });

  it('puts spacing, size and layout lengths on one scale: `p-2`, `size-control-lg`, `w-rail`', () => {
    expect(built.css).toContain('--spacing-0: 0px;');
    expect(built.css).toContain('--spacing-2: 8px;');
    expect(built.css).toContain('--spacing-0-5: 2px;');
    expect(built.css).toContain('--spacing-control-lg: 32px;');
    expect(built.css).toContain('--spacing-rail: 60px;');
    expect(built.css).toContain('--radius-md: 8px;');
  });

  it('keeps ratios and bounds out of the spacing scale', () => {
    expect(built.css).toContain('--layout-pages-share: 0.4;');
    expect(built.css).not.toContain('--spacing-pages-share');
  });

  it('refuses two lengths that would share a name on the scale', () => {
    const clash = design.replace(/^(\s+)rail: 60px$/m, '$1rail: 60px\n$1control-lg: 60px');
    expect(clash).not.toBe(design);
    expect(() => buildTokens(clash)).toThrow(/--spacing-control-lg/);
  });

  it('makes a motion utility that sets the time and the curve, and no wait', () => {
    const utility = /@utility motion-tooltip-enter \{([\s\S]*?)\}/.exec(built.css)?.[1] ?? '';
    expect(utility).toContain('transition-duration: var(--motion-tooltip-enter-duration);');
    expect(utility).toContain('transition-timing-function: var(--motion-tooltip-enter-easing);');
    // The token's delay is the hover wait, applied in code; it is not a CSS transition delay.
    expect(utility).toContain('transition-delay: 0s;');
  });

  it('lists the names classes can use, for the class merger and the class check', () => {
    expect(built.ts).toContain('"names": {');
    const names = JSON.parse(
      /export const tokens = (\{[\s\S]*\}) as const;/.exec(built.ts)?.[1] ?? '{}',
    ).names as Record<string, string[]>;
    expect(names.color).toContain('surface-card');
    expect(names.text).toContain('body-strong');
    expect(names.spacing).toEqual(expect.arrayContaining(['0', '2', '0-5', 'rail', 'icon-md']));
    expect(names.radius).toContain('md');
    expect(names.shadow).toContain('float');
  });

  it('writes motion, elevation, opacity and layers', () => {
    expect(built.css).toContain('--motion-tooltip-enter-duration: 165ms;');
    expect(built.css).toContain('--motion-tooltip-enter-delay: 200ms;');
    expect(built.css).toContain('--motion-tooltip-enter-easing: cubic-bezier(0.24, 1, 0.4, 1);');
    expect(built.css).toContain('--shadow-float: 0 4px 10px 0 var(--color-shadow);');
    expect(built.css).toContain('--opacity-disabled: 0.5;');
    expect(built.css).toContain('--layer-panel: 3;');
  });

  it('exports the numbers behaviour code needs', () => {
    expect(built.ts).toContain('"rail": 60');
    expect(built.ts).toContain('"pagesShare": 0.4');
    expect(built.ts).toContain('"stiffness": 380');
    expect(built.ts).toContain('"tooltipEnter": {');
  });

  it('rejects a DESIGN.md with errors', () => {
    const broken = design.replace(
      "backgroundColor: '{colors.ground}'",
      "backgroundColor: '{colors.nope}'",
    );
    expect(() => buildTokens(broken)).toThrow(/colors\.nope/);
  });
});

describe('generated files', () => {
  const built = buildTokens(design);

  it('tokens.css is what DESIGN.md generates (run `npm run tokens:build`)', () => {
    expect(read('src/design-system/tokens.css')).toBe(built.css);
  });

  it('tokens.ts is what DESIGN.md generates (run `npm run tokens:build`)', () => {
    expect(read('src/design-system/tokens.ts')).toBe(built.ts);
  });
});

describe('UI SDK theme', () => {
  const theme = read('src/design-system/theme.css');
  const tokens = buildTokens(design).css;
  const webCss = read('node_modules/@ui-sdk/core/dist/web.css');
  const themeable = [...new Set(webCss.match(/--ui-[a-z0-9-]+(?=:)/g) ?? [])].filter(
    // Icons are drawn by web.css; grid, checker and rating belong to components this app does not use.
    (name) => !/^--ui-(icon|checker|grid-line|rating|tree)/.test(name),
  );

  it('finds the tokens web.css is themed with', () => {
    expect(themeable).toContain('--ui-background');
    expect(themeable.length).toBeGreaterThanOrEqual(19);
  });

  it.each(themeable)('sets %s from a DESIGN.md token', (name) => {
    const match = new RegExp(`${name}:\\s*([^;]+);`).exec(theme);
    expect(match, `${name} is not set in theme.css`).not.toBeNull();
    const references = match?.[1]?.match(/var\((--[a-z0-9-]+)\)/g) ?? [];
    expect(references.length, `${name} must be a var() of a generated token`).toBeGreaterThan(0);
    for (const reference of references) {
      const token = reference.slice(4, -1);
      expect(tokens, `${token} is not generated from DESIGN.md`).toContain(`${token}:`);
    }
  });

  it('uses no literal values', () => {
    const body = theme.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|\d+(px|rem|ms)\b/i);
  });
});

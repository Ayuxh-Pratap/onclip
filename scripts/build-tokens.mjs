// Generates src/design-system/tokens.css (the Tailwind theme) and tokens.ts from DESIGN.md.
// DESIGN.md is parsed with the design.md linter's own parser, so the generator
// and `npm run design:lint` cannot disagree about what the file says.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lint } from '@google/design.md/linter';

const FALLBACK_SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const FALLBACK_MONO = '"SF Mono", Menlo, Consolas, monospace';
const MONO_FAMILIES = new Set(['ui-monospace', 'monospace']);

/** @param {unknown} collection */
const entries = (collection) =>
  collection instanceof Map ? [...collection.entries()] : Object.entries(collection ?? {});

/** @param {string} name */
const kebab = (name) => name.replace(/\./g, '-');

/** @param {string} name */
const camel = (name) => name.replace(/[-.]([a-z0-9])/g, (_, char) => char.toUpperCase());

/** @param {{ value: number, unit: string }} dimension */
const cssDimension = (dimension) => `${dimension.value}${dimension.unit}`;

/** @param {{ hex: string, r: number, g: number, b: number, a?: number }} color */
const cssColor = (color) =>
  color.a === undefined || color.a === 1
    ? color.hex.slice(0, 7)
    : `rgb(${color.r} ${color.g} ${color.b} / ${color.a})`;

/** @param {string} duration */
const milliseconds = (duration) => Number(String(duration).replace(/ms$/, ''));

/**
 * @param {string} markdown The contents of DESIGN.md.
 * @returns {{ css: string, ts: string }}
 */
export function buildTokens(markdown) {
  const report = lint(markdown);
  const errors = report.findings.filter((finding) => finding.severity === 'error');
  if (errors.length > 0) {
    throw new Error(
      `DESIGN.md has errors:\n${errors.map((e) => `  ${e.path ?? ''} ${e.message}`).join('\n')}`,
    );
  }
  const system = report.designSystem;
  const unknown = /** @type {Record<string, any>} */ (system.unknownKeyValues ?? {});
  const motion = unknown.motion ?? {};
  const extensions = unknown.extensions ?? {};

  /** Tailwind theme variables: each one is a CSS custom property and makes utilities. */
  /** @type {string[]} */
  const theme = [];
  /** Custom properties that no Tailwind namespace covers; used as `z-(--layer-panel)` and so on. */
  /** @type {string[]} */
  const root = [];
  /** @type {string[]} */
  const utilities = [];
  /** @type {Record<string, any>} */
  const ts = {
    color: {},
    text: {},
    space: {},
    size: {},
    layout: {},
    radius: {},
    shadow: {},
    motion: {},
    spring: {},
    opacity: {},
    layer: {},
    /** The names Tailwind classes can use, by theme namespace: `bg-<color>`, `p-<spacing>`. */
    names: { color: [], text: [], radius: [], spacing: ['0'], shadow: [] },
  };

  theme.push('  /* colours: bg-panel, text-text-primary, border-border */');
  for (const [name, color] of entries(system.colors)) {
    theme.push(`  --color-${kebab(name)}: ${cssColor(color)};`);
    ts.color[camel(name)] = cssColor(color);
    ts.names.color.push(kebab(name));
  }

  theme.push('', '  /* typography: font-sans, and text-body for size, line height and weight */');
  const families = new Set(entries(system.typography).map(([, level]) => level.fontFamily));
  for (const family of families) {
    if (MONO_FAMILIES.has(family)) {
      theme.push(`  --font-mono: ${family}, ${FALLBACK_MONO};`);
    } else {
      theme.push(`  --font-sans: "${family}", ${FALLBACK_SANS};`);
    }
  }
  for (const [name, level] of entries(system.typography)) {
    const lineHeight =
      typeof level.lineHeight === 'number' ? level.lineHeight : cssDimension(level.lineHeight);
    theme.push(`  --text-${kebab(name)}: ${cssDimension(level.fontSize)};`);
    theme.push(`  --text-${kebab(name)}--line-height: ${lineHeight};`);
    theme.push(`  --text-${kebab(name)}--font-weight: ${level.fontWeight};`);
    ts.names.text.push(kebab(name));
    ts.text[camel(name)] = {
      size: level.fontSize.value,
      lineHeight: typeof level.lineHeight === 'number' ? level.lineHeight : level.lineHeight.value,
      weight: level.fontWeight,
      mono: MONO_FAMILIES.has(level.fontFamily),
    };
  }

  theme.push('', '  /* shape: rounded-md */');
  for (const [name, radius] of entries(system.rounded)) {
    theme.push(`  --radius-${kebab(name)}: ${cssDimension(radius)};`);
    ts.radius[camel(name)] = radius.value;
    ts.names.radius.push(kebab(name));
  }

  theme.push('', '  /* spacing, sizes and layout share one scale: p-2, size-icon-md, w-rail */');
  // Unitless spacing values (ratios, zoom bounds) are only in the symbol table.
  const spacing = entries(system.symbolTable).filter(([path]) => path.startsWith('spacing.'));
  /** @type {Map<string, string>} */
  const spacingKeys = new Map();
  // Nothing is a length too, and not a design decision: p-0, inset-0.
  theme.push('  --spacing-0: 0px;');
  for (const [path, value] of spacing) {
    const name = path.slice('spacing.'.length);
    const group = name.startsWith('size.')
      ? 'size'
      : name.startsWith('layout.')
        ? 'layout'
        : 'space';
    const key = group === 'space' ? name : name.slice(group.length + 1);
    const number = typeof value === 'number' ? value : value.value;
    ts[group][group === 'space' ? key : camel(key)] = number;
    if (typeof value === 'number') {
      // A ratio or a bound, not a length: no utility, only a custom property.
      root.push(`  --${group}-${kebab(key)}: ${value};`);
      continue;
    }
    const clash = spacingKeys.get(kebab(key));
    if (clash !== undefined) {
      throw new Error(
        `DESIGN.md: spacing.${name} and spacing.${clash} would both be --spacing-${kebab(key)}`,
      );
    }
    spacingKeys.set(kebab(key), name);
    ts.names.spacing.push(kebab(key));
    theme.push(`  --spacing-${kebab(key)}: ${cssDimension(value)};`);
  }

  // A motion token's delay is a wait before the change starts (a tooltip's hover delay); code
  // reads it from tokens.ts. The motion-* utilities set how long the change takes and its curve.
  root.push('', '  /* motion: use the motion-* utilities below */');
  for (const [name, token] of Object.entries(motion)) {
    root.push(`  --motion-${name}-duration: ${token.duration};`);
    root.push(`  --motion-${name}-delay: ${token.delay};`);
    root.push(`  --motion-${name}-easing: ${token.timingFunction};`);
    utilities.push(
      `@utility motion-${name} {`,
      `  --tw-duration: var(--motion-${name}-duration);`,
      `  --tw-ease: var(--motion-${name}-easing);`,
      `  transition-duration: var(--motion-${name}-duration);`,
      // No wait before it starts: UI SDK's default stylesheet delays button transitions.
      '  transition-delay: 0s;',
      `  transition-timing-function: var(--motion-${name}-easing);`,
      '}',
      '',
    );
    ts.motion[camel(name)] = {
      duration: milliseconds(token.duration),
      delay: milliseconds(token.delay),
    };
  }

  theme.push('', '  /* elevation: shadow-float */');
  for (const [name, shadow] of Object.entries(extensions.elevation ?? {})) {
    const value = String(shadow).replace(
      /\{colors\.([a-z0-9.-]+)\}/g,
      (_, path) => `var(--color-${kebab(path)})`,
    );
    theme.push(`  --shadow-${name}: ${value};`);
    ts.shadow[camel(name)] = value;
    ts.names.shadow.push(name);
  }
  root.push(
    '',
    '  /* opacity, scale, stroke and stacking: opacity-(--opacity-disabled), z-(--layer-panel) */',
  );
  // Every other extension group is a set of unitless numbers: opacity, layer, scale, stroke.
  for (const [group, values] of Object.entries(extensions)) {
    if (group === 'elevation' || group === 'spring') continue;
    ts[group] ??= {};
    for (const [name, value] of Object.entries(values)) {
      root.push(`  --${group}-${name}: ${value};`);
      ts[group][camel(name)] = value;
    }
  }
  Object.assign(ts.spring, extensions.spring ?? {});

  const banner = 'GENERATED from DESIGN.md by scripts/build-tokens.mjs. Do not edit.';
  const css = [
    `/* ${banner} */`,
    '',
    '/*',
    ' * The Tailwind theme. `--*: initial` removes every Tailwind default, so the only colours,',
    ' * sizes, radii, type levels and shadows a class can name are the ones DESIGN.md defines.',
    ' */',
    '@theme static {',
    '  --*: initial;',
    '',
    ...theme,
    '}',
    '',
    ':root {',
    ...root.slice(root[0] === '' ? 1 : 0),
    '}',
    '',
    ...utilities,
  ].join('\n');
  return {
    css,
    ts: `// ${banner}\nexport const tokens = ${JSON.stringify(ts, null, 2)} as const;\n\nexport type Tokens = typeof tokens;\n`,
  };
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const root = resolve(dirname(self), '..');
  const built = buildTokens(readFileSync(resolve(root, 'DESIGN.md'), 'utf8'));
  writeFileSync(resolve(root, 'src/design-system/tokens.css'), built.css);
  writeFileSync(resolve(root, 'src/design-system/tokens.ts'), built.ts);
  console.log('Wrote src/design-system/tokens.css and tokens.ts');
}

// Generates src/design-system/tokens.css and tokens.ts from DESIGN.md.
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

  /** @type {string[]} */
  const css = [];
  /** @type {Record<string, any>} */
  const ts = {
    color: {},
    space: {},
    size: {},
    layout: {},
    radius: {},
    motion: {},
    spring: {},
    opacity: {},
    layer: {},
  };

  css.push('  /* colours */');
  for (const [name, color] of entries(system.colors)) {
    css.push(`  --color-${kebab(name)}: ${cssColor(color)};`);
    ts.color[camel(name)] = cssColor(color);
  }

  css.push('', '  /* typography */');
  const families = new Set(entries(system.typography).map(([, level]) => level.fontFamily));
  for (const family of families) {
    if (MONO_FAMILIES.has(family)) {
      css.push(`  --font-family-mono: ${family}, ${FALLBACK_MONO};`);
    } else {
      css.push(`  --font-family: "${family}", ${FALLBACK_SANS};`);
    }
  }
  for (const [name, level] of entries(system.typography)) {
    const family = MONO_FAMILIES.has(level.fontFamily)
      ? 'var(--font-family-mono)'
      : 'var(--font-family)';
    const lineHeight =
      typeof level.lineHeight === 'number' ? level.lineHeight : cssDimension(level.lineHeight);
    css.push(
      `  --font-${kebab(name)}: ${level.fontWeight} ${cssDimension(level.fontSize)}/${lineHeight} ${family};`,
    );
    css.push(`  --font-size-${kebab(name)}: ${cssDimension(level.fontSize)};`);
    css.push(`  --leading-${kebab(name)}: ${lineHeight};`);
  }

  css.push('', '  /* shape */');
  for (const [name, radius] of entries(system.rounded)) {
    css.push(`  --radius-${kebab(name)}: ${cssDimension(radius)};`);
    ts.radius[camel(name)] = radius.value;
  }

  css.push('', '  /* spacing, sizes and layout */');
  // Unitless spacing values (ratios, zoom bounds) are only in the symbol table.
  const spacing = entries(system.symbolTable).filter(([path]) => path.startsWith('spacing.'));
  for (const [path, value] of spacing) {
    const name = path.slice('spacing.'.length);
    const group = name.startsWith('size.')
      ? 'size'
      : name.startsWith('layout.')
        ? 'layout'
        : 'space';
    const key = group === 'space' ? name : name.slice(group.length + 1);
    const number = typeof value === 'number' ? value : value.value;
    const text = typeof value === 'number' ? String(value) : cssDimension(value);
    css.push(`  --${group}-${kebab(key)}: ${text};`);
    ts[group][group === 'space' ? key : camel(key)] = number;
  }

  css.push('', '  /* motion */');
  for (const [name, token] of Object.entries(motion)) {
    css.push(`  --motion-${name}-duration: ${token.duration};`);
    css.push(`  --motion-${name}-delay: ${token.delay};`);
    css.push(`  --motion-${name}-easing: ${token.timingFunction};`);
    ts.motion[camel(name)] = {
      duration: milliseconds(token.duration),
      delay: milliseconds(token.delay),
    };
  }

  css.push('', '  /* elevation, opacity and stacking */');
  for (const [name, shadow] of Object.entries(extensions.elevation ?? {})) {
    const value = String(shadow).replace(
      /\{colors\.([a-z0-9.-]+)\}/g,
      (_, path) => `var(--color-${kebab(path)})`,
    );
    css.push(`  --shadow-${name}: ${value};`);
  }
  // Every other extension group is a set of unitless numbers: opacity, layer, scale, stroke.
  for (const [group, values] of Object.entries(extensions)) {
    if (group === 'elevation' || group === 'spring') continue;
    ts[group] ??= {};
    for (const [name, value] of Object.entries(values)) {
      css.push(`  --${group}-${name}: ${value};`);
      ts[group][camel(name)] = value;
    }
  }
  Object.assign(ts.spring, extensions.spring ?? {});

  const banner = 'GENERATED from DESIGN.md by scripts/build-tokens.mjs. Do not edit.';
  return {
    css: `/* ${banner} */\n:root {\n${css.join('\n')}\n}\n`,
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

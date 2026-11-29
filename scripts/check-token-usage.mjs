// Fails when a stylesheet or component uses a literal value instead of a token.
// DESIGN.md is the only place a design value may be written down.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const COLOR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g;
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const NAMED = /(?<![\w-])(?:black|white|red|green|blue|gray|grey)(?![\w-])/g;
const UNIT = /(?<![\w-])-?(?:\d*\.)?\d+(?:px|rem|em|ms|s|vh|vw)\b/g;

/** @typedef {{ line: number, property: string, value: string }} Violation */

/**
 * @param {string} css
 * @returns {Violation[]}
 */
export function findCssViolations(css) {
  // Comments are blanked, not removed, so line numbers survive.
  const source = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  /** @type {Violation[]} */
  const violations = [];
  const declaration = /(?<=[{;]\s*)(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)(?=[;}])/g;
  for (const match of source.matchAll(declaration)) {
    const property = match[1] ?? '';
    const raw = match[2] ?? '';
    // Token references are opaque: `--space-0-5` holds digits that are not a literal.
    const value = raw.replace(/var\(\s*--[\w-]+\s*\)/g, 'var()');
    const line = source.slice(0, match.index).split('\n').length;
    const found = [
      ...value.matchAll(HEX),
      ...value.matchAll(COLOR_FUNCTION),
      ...value.matchAll(NAMED),
      ...value.matchAll(UNIT),
    ]
      .filter((hit) => !/^-?0(?:px|rem|em|ms|s)?$/.test(hit[0]))
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    for (const hit of found) violations.push({ line, property, value: hit[0] });
  }
  return violations;
}

/**
 * @param {string} source A .ts or .tsx file.
 * @returns {{ line: number, value: string }[]}
 */
export function findSourceViolations(source) {
  /** @type {{ line: number, value: string }[]} */
  const violations = [];
  const literal = /(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g;
  for (const match of source.matchAll(literal)) {
    const text = match[2] ?? '';
    const line = source.slice(0, match.index).split('\n').length;
    for (const hit of text.matchAll(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/g)) {
      violations.push({ line, value: hit[0] });
    }
    for (const hit of text.matchAll(/\b(?:rgba?|hsla?)\(/g))
      violations.push({ line, value: hit[0] });
  }
  return violations;
}

/** @param {string} directory @returns {string[]} */
function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const root = resolve(dirname(self), '..');
  const files = walk(join(root, 'src'));
  let count = 0;
  for (const file of files) {
    const name = relative(root, file).split(sep).join('/');
    if (name === 'src/design-system/tokens.css' || name === 'src/design-system/tokens.ts') continue;
    const text = readFileSync(file, 'utf8');
    if (name.endsWith('.css')) {
      for (const v of findCssViolations(text)) {
        count += 1;
        console.error(`${name}:${v.line}  ${v.property}: ${v.value} is not a token`);
      }
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      for (const v of findSourceViolations(text)) {
        count += 1;
        console.error(`${name}:${v.line}  ${v.value} is not a token`);
      }
    }
  }
  if (count > 0) {
    console.error(`\n${count} literal value(s). Add a token to DESIGN.md and use it.`);
    process.exit(1);
  }
  console.log('Token usage: every value is a token.');
}

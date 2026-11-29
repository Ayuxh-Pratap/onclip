// Fails when a component uses a class Tailwind does not know, or one that carries a design
// value of its own instead of a token from DESIGN.md.
//
// The Tailwind theme (src/design-system/tokens.css) has no defaults, so `p-5` or `bg-red-500`
// produce no CSS at all and would fail silently; this check turns that into an error. Classes
// that take any number or any value (`z-10`, `opacity-50`, `w-[37px]`) are checked for literals.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findCssViolations } from './check-token-usage.mjs';

/** Classes that style nothing themselves: they mark an element for `group-*:` and `peer-*:`. */
const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/;

/**
 * Bare numbers that are not design values: full or no opacity, the first stacking level,
 * "take the free space", "do not grow or shrink".
 */
const PLAIN_NUMBERS = new Set(['opacity-100', 'opacity-0', 'z-0', 'flex-1', 'grow-0', 'shrink-0']);

/** Counting utilities, where the number is a count and not a measurement. */
const COUNTING = /^(?:grid-cols|grid-rows|col-span|row-span|order|line-clamp|columns)-\d+$/;

/**
 * Splits `hover:data-pressed:bg-panel` into its variants and its utility, leaving colons inside
 * brackets and parentheses alone.
 * @param {string} name
 * @returns {{ variants: string[], utility: string }}
 */
export function splitClass(name) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < name.length; index += 1) {
    const char = name[index];
    if (char === '[' || char === '(') depth += 1;
    else if (char === ']' || char === ')') depth -= 1;
    else if (char === ':' && depth === 0) {
      parts.push(name.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(name.slice(start));
  const utility = (parts.pop() ?? '').replace(/^!|!$/g, '');
  return { variants: parts, utility };
}

const looksLikeAClass = (word) => /^[a-z!*@[(-]/.test(word) && !/[.,;?]$/.test(word);

/**
 * The lists of class names in a source file: `className` attributes, the string arguments of
 * `cn(...)` and `controlClass(...)`, and any other string made of several class-shaped words.
 * @param {string} original
 * @returns {{ line: number, classes: string[], certain: boolean }[]}
 */
export function extractClassLists(original) {
  // Comments are blanked, not removed, so line numbers survive.
  const blank = (/** @type {string} */ comment) => comment.replace(/[^\n]/g, ' ');
  const source = original.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(?<=^|\s)\/\/.*$/gm, blank);
  /** @type {{ line: number, classes: string[], certain: boolean }[]} */
  const lists = [];
  // The spans that certainly hold classes: the inside of cn(...) and controlClass(...) calls
  // (calls, not the declaration of the function itself).
  /** @type {[number, number][]} */
  const calls = [];
  for (const match of source.matchAll(/(?<!function )\b(?:cn|controlClass)\(/g)) {
    let depth = 1;
    let index = (match.index ?? 0) + match[0].length;
    while (index < source.length && depth > 0) {
      if (source[index] === '(') depth += 1;
      else if (source[index] === ')') depth -= 1;
      index += 1;
    }
    calls.push([match.index ?? 0, index]);
  }
  const literal = /(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g;
  for (const match of source.matchAll(literal)) {
    const text = match[2] ?? '';
    const at = match.index ?? 0;
    // A template with an expression in it is not a fixed list of classes.
    if (match[1] === '`' && text.includes('${')) continue;
    const classes = text.split(/\s+/).filter(Boolean);
    if (classes.length === 0) continue;
    const inCall = calls.some(([from, to]) => at > from && at < to);
    const isAttribute = /className=\{?\s*$/.test(source.slice(Math.max(0, at - 14), at));
    const certain = inCall || isAttribute;
    if (!certain && (classes.length < 2 || !classes.every(looksLikeAClass))) continue;
    lists.push({ line: source.slice(0, at).split('\n').length, classes, certain });
  }
  return lists;
}

/**
 * What is wrong with one class, or undefined when it is fine.
 * @param {string} name The class as written, variants included.
 * @param {string | null} css The CSS Tailwind generates for it; null when it generates none.
 * @param {readonly string[]} tokenNames Every name the theme defines (colours, sizes, ...).
 * @returns {string | undefined}
 */
export function classProblem(name, css, tokenNames) {
  if (MARKER.test(name)) return undefined;
  if (css === null) return 'is not a class: Tailwind knows no utility or theme value by that name';
  const { utility } = splitClass(name);
  const bare = utility.replace(/^-/, '');
  // A class named after a token is the token: `shadow-float`, `p-2`, `text-body`.
  if (tokenNames.some((token) => bare.endsWith(`-${token}`))) return undefined;
  if (PLAIN_NUMBERS.has(bare) || COUNTING.test(bare)) return undefined;
  if (/-\d+(?:\.\d+)?$/.test(bare)) {
    return 'is a bare number, not a token: add the value to DESIGN.md and use its name';
  }
  // Only the rule itself: the @property rules Tailwind adds describe its own variables.
  const rule = css.split(/\n@property /)[0] ?? '';
  const literals = findCssViolations(rule).filter((found) => !found.property.startsWith('--tw-'));
  if (literals.length > 0) {
    return `carries the literal ${literals[0]?.value}: add the value to DESIGN.md and use its name`;
  }
  return undefined;
}

/** @param {string} directory @returns {string[]} */
function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/**
 * Loads the app's Tailwind setup and returns a function that gives the CSS for a class.
 * @param {string} root The repository root.
 */
export async function loadTailwind(root) {
  const { __unstable__loadDesignSystem } = await import('@tailwindcss/node');
  const base = resolve(root, 'src/app');
  const design = await __unstable__loadDesignSystem(
    readFileSync(resolve(base, 'globals.css'), 'utf8'),
    { base },
  );
  /** @type {Map<string, string | null>} */
  const cache = new Map();
  /** @param {string} name @returns {string | null} */
  return (name) => {
    if (!cache.has(name)) cache.set(name, design.candidatesToCss([name])[0] ?? null);
    return cache.get(name) ?? null;
  };
}

/** @param {string} root @returns {string[]} */
export function tokenNamesOf(root) {
  const source = readFileSync(resolve(root, 'src/design-system/tokens.ts'), 'utf8');
  const json = /export const tokens = (\{[\s\S]*\}) as const;/.exec(source)?.[1] ?? '{}';
  const names = /** @type {Record<string, string[]>} */ (JSON.parse(json).names ?? {});
  return Object.values(names).flat();
}

/**
 * @param {string} root
 * @returns {Promise<string[]>} One line per problem.
 */
export async function checkClasses(root) {
  const cssFor = await loadTailwind(root);
  const tokenNames = tokenNamesOf(root);
  const problems = [];
  const files = ['src/app', 'src/components', 'src/features'].flatMap((folder) =>
    walk(join(root, folder)),
  );
  for (const file of files) {
    const name = relative(root, file).split(sep).join('/');
    if (!/\.tsx?$/.test(name) || /\.test\.tsx?$/.test(name)) continue;
    for (const list of extractClassLists(readFileSync(file, 'utf8'))) {
      const found = list.classes.map((className) => ({
        className,
        problem: classProblem(className, cssFor(className), tokenNames),
        known: MARKER.test(className) || cssFor(className) !== null,
      }));
      // A string that only might be classes is one when Tailwind knows any word in it.
      if (!list.certain && !found.some((entry) => entry.known)) continue;
      for (const { className, problem } of found) {
        if (problem !== undefined) problems.push(`${name}:${list.line}  ${className} ${problem}`);
      }
    }
  }
  return problems;
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const problems = await checkClasses(resolve(dirname(self), '..'));
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} class problem(s). See AGENTS.md, "Styling".`);
    process.exit(1);
  }
  console.log('Classes: every class exists and is made of tokens.');
}

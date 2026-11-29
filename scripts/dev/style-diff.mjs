// Development aid: compares two files written by scripts/dev/style-snapshot.mjs.
// usage: node scripts/dev/style-diff.mjs <before.json> <after.json> [--ignore prop,prop] [--limit n]
import { readFileSync } from 'node:fs';

const [beforeFile, afterFile, ...flags] = process.argv.slice(2);
const flag = (name) => {
  const index = flags.indexOf(name);
  return index === -1 ? undefined : flags[index + 1];
};
const ignore = new Set((flag('--ignore') ?? '').split(',').filter(Boolean));
const limit = Number(flag('--limit') ?? 60);

const before = JSON.parse(readFileSync(beforeFile, 'utf8'));
const after = JSON.parse(readFileSync(afterFile, 'utf8'));

let total = 0;
/** @type {Map<string, number>} */
const byProp = new Map();
const lines = [];

const SIDES = ['top', 'right', 'bottom', 'left'];
const ZERO_SHADOW = 'rgba(0, 0, 0, 0) 0px 0px 0px 0px';

/** Drops differences that cannot be seen: the style of a border with no width, and so on. */
const normalise = (style) => {
  const result = { ...style };
  for (const side of SIDES) {
    if (result[`border-${side}-width`] === '0px') {
      result[`border-${side}-style`] = '-';
      result[`border-${side}-color`] = '-';
    }
  }
  if (result['outline-style'] === 'none') {
    result['outline-color'] = '-';
    result['outline-width'] = '-';
    result['outline-offset'] = '-';
  }
  const durations = (result['transition-duration'] ?? '').split(', ');
  if (durations.every((duration) => duration === '0s')) {
    result['transition-property'] = '-';
    result['transition-timing-function'] = '-';
    result['transition-delay'] = '-';
    result['transition-duration'] = '-';
  }
  if (result['animation-name'] === 'none') result['animation-duration'] = '-';
  const shadow = (result['box-shadow'] ?? '')
    .split(/, (?=rgb)/)
    .filter((part) => part !== ZERO_SHADOW && part !== 'none' && part !== '')
    .join(', ');
  result['box-shadow'] = shadow === '' ? 'none' : shadow;
  if (result['flex-basis'] === '0%') result['flex-basis'] = '0px';
  const scale = (result.scale ?? '').split(' ');
  if (scale.length === 2 && scale[0] === scale[1]) result.scale = scale[0];
  return result;
};

const compareStyle = (where, rawA, rawB) => {
  const a = rawA && normalise(rawA);
  const b = rawB && normalise(rawB);
  if (a === undefined && b === undefined) return;
  if (a === undefined || b === undefined) {
    total += 1;
    lines.push(`${where}: pseudo-element ${a === undefined ? 'added' : 'removed'}`);
    return;
  }
  for (const prop of Object.keys(a)) {
    if (ignore.has(prop) || a[prop] === b[prop]) continue;
    total += 1;
    byProp.set(prop, (byProp.get(prop) ?? 0) + 1);
    lines.push(`${where}  ${prop}: ${a[prop]}  ->  ${b[prop]}`);
  }
};

const compareList = (group, name, a, b) => {
  if (a.length !== b.length) {
    total += 1;
    lines.push(`${group}/${name}: ${a.length} elements before, ${b.length} after`);
  }
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    const where = `${group}/${name} #${index} <${b[index].id}>`;
    if (a[index].id !== b[index].id) {
      total += 1;
      lines.push(`${where}: was <${a[index].id}>`);
      continue;
    }
    if (a[index].box && b[index].box && a[index].box.join() !== b[index].box.join()) {
      total += 1;
      byProp.set('(box)', (byProp.get('(box)') ?? 0) + 1);
      lines.push(`${where}  box: ${a[index].box.join(' ')}  ->  ${b[index].box.join(' ')}`);
    }
    compareStyle(where, a[index].style, b[index].style);
    compareStyle(`${where}::before`, a[index].before, b[index].before);
    compareStyle(`${where}::after`, a[index].after, b[index].after);
  }
};

for (const group of ['states', 'hovers']) {
  for (const name of Object.keys(before[group])) {
    if (after[group][name] === undefined) {
      lines.push(`${group}/${name}: missing after`);
      total += 1;
      continue;
    }
    compareList(group, name, before[group][name], after[group][name]);
  }
}

console.log(`${total} difference(s)`);
console.log(
  [...byProp.entries()]
    .sort((x, y) => y[1] - x[1])
    .map(([prop, count]) => `  ${count}  ${prop}`)
    .join('\n'),
);
// The same difference repeats across states; show each distinct one once.
const seen = new Set();
const distinct = lines.filter((line) => {
  const key = line.replace(/^(states|hovers)\/[\w-]+ #\d+ /, '');
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
console.log(`${distinct.length} distinct:`);
console.log(distinct.slice(0, limit).join('\n'));
if (distinct.length > limit) console.log(`... and ${distinct.length - limit} more`);

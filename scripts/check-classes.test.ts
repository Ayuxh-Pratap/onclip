import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  checkClasses,
  classProblem,
  extractClassLists,
  loadTailwind,
  splitClass,
  tokenNamesOf,
} from './check-classes.mjs';

const root = resolve(__dirname, '..');

describe('splitClass', () => {
  it('separates variants from the utility', () => {
    expect(splitClass('hover:data-pressed:bg-panel')).toEqual({
      variants: ['hover', 'data-pressed'],
      utility: 'bg-panel',
    });
  });

  it('leaves colons inside brackets and parentheses alone', () => {
    expect(splitClass('group-[:not([data-placed])]/canvas:invisible').utility).toBe('invisible');
    expect(splitClass('border-(length:--spacing-border)')).toEqual({
      variants: [],
      utility: 'border-(length:--spacing-border)',
    });
    expect(splitClass('[&_[data-slot=menu-shortcut]]:ms-auto').utility).toBe('ms-auto');
  });
});

describe('extractClassLists', () => {
  const classesOf = (source: string) => extractClassLists(source).map((list) => list.classes);

  it('reads className attributes', () => {
    expect(classesOf('<div className="flex gap-2" />')).toEqual([['flex', 'gap-2']]);
    expect(classesOf("<div className={'hidden'} />")).toEqual([['hidden']]);
  });

  it('reads every string inside cn() and controlClass(), single words included', () => {
    expect(classesOf("cn('flex gap-2', hidden && 'hidden', className)")).toEqual([
      ['flex', 'gap-2'],
      ['hidden'],
    ]);
    expect(classesOf("controlClass({ variant }, cn('m-0', className))")).toEqual([['m-0']]);
  });

  it('reads a constant that is a list of classes', () => {
    expect(classesOf("const LABEL = 'min-w-0 flex-1 truncate';")).toEqual([
      ['min-w-0', 'flex-1', 'truncate'],
    ]);
  });

  it('marks what is certainly a class list, so one unknown word in it is reported', () => {
    expect(extractClassLists('<div className="flx" />')[0]?.certain).toBe(true);
    expect(extractClassLists("const A = 'flx gap-2';")[0]?.certain).toBe(false);
  });

  it('leaves alone single words, sentences, comments and the function declaration', () => {
    expect(classesOf("const TOOL = 'select';")).toEqual([]);
    expect(classesOf("const text = 'Scroll to pan. Hold Control and scroll.';")).toEqual([]);
    expect(classesOf("cn(\n  // the `shortcut` prop's text\n  'ms-auto',\n)")).toEqual([
      ['ms-auto'],
    ]);
    expect(classesOf("export function cn(a = 'plain') {}")).toEqual([]);
  });

  it('reports the line a list is on', () => {
    expect(extractClassLists('\n\n<div className="flex" />')[0]?.line).toBe(3);
  });
});

describe('classProblem, against the real Tailwind setup', () => {
  let cssFor: (name: string) => string | null;
  let names: string[];
  beforeAll(async () => {
    cssFor = await loadTailwind(root);
    names = tokenNamesOf(root);
  });
  const problem = (name: string) => classProblem(name, cssFor(name), names);

  it('accepts classes named after tokens', () => {
    for (const name of [
      'p-2',
      'gap-1-5',
      'w-rail',
      'size-icon-md',
      '-ms-border',
      'bg-panel',
      'text-body',
      'text-text-primary',
      'rounded-md',
      'shadow-float',
      'hover:bg-fill-hover',
      'data-pressed:hover:bg-fill-pressed',
    ]) {
      expect(problem(name), name).toBeUndefined();
    }
  });

  it('accepts classes that carry no design value', () => {
    for (const name of [
      'flex',
      'flex-1',
      'truncate',
      'absolute',
      'inset-0',
      'size-full',
      'start-1/2',
      '-translate-x-1/2',
      'opacity-100',
      'border-0',
      'rounded-none',
      'transition-[opacity,scale]',
      'motion-state-change',
      'focus-ring:outline-none',
      "after:content-['']",
      'group',
      'peer',
      'group/frame',
    ]) {
      expect(problem(name), name).toBeUndefined();
    }
  });

  it('accepts a value taken from a token variable, and arithmetic on tokens', () => {
    for (const name of [
      'border-(length:--spacing-border)',
      'z-(--layer-panel)',
      'opacity-(--opacity-disabled)',
      'w-[calc(var(--spacing-preview)+var(--spacing-menu))]',
      'before:inset-x-[calc(-0.5*var(--spacing-handle))]',
    ]) {
      expect(problem(name), name).toBeUndefined();
    }
  });

  it('rejects a class Tailwind does not know: a default the theme removed, or a typo', () => {
    for (const name of ['p-5', 'bg-red-500', 'text-sm', 'font-bold', 'rounded-2xl', 'flx']) {
      expect(problem(name), name).toMatch(/is not a class/);
    }
  });

  it('rejects a literal in an arbitrary value', () => {
    expect(problem('w-[37px]')).toMatch(/literal 37px/);
    expect(problem('bg-[#ff0000]')).toMatch(/literal #ff0000/);
    expect(problem('duration-[150ms]')).toMatch(/literal 150ms/);
    expect(problem('w-[calc(100%-12px)]')).toMatch(/literal 12px/);
  });

  it('rejects a utility with a value built in', () => {
    expect(problem('border')).toMatch(/literal 1px/);
    expect(problem('duration-150')).toMatch(/bare number|literal/);
  });

  it('rejects a bare number that is not on the spacing scale', () => {
    expect(problem('z-10')).toMatch(/bare number/);
    expect(problem('opacity-50')).toMatch(/bare number/);
    expect(problem('hover:scale-95')).toMatch(/bare number/);
  });
});

describe('the source', () => {
  it('uses only classes that exist and are made of tokens', async () => {
    expect(await checkClasses(root)).toEqual([]);
  });
});

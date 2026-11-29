import { describe, expect, it } from 'vitest';
import { findCssViolations, findSourceViolations } from './check-token-usage.mjs';

const values = (css: string) => findCssViolations(css).map((violation) => violation.value);

describe('findCssViolations', () => {
  it('accepts declarations made only of tokens', () => {
    const css = `.row { padding: var(--space-1-5) var(--space-2); color: var(--color-text-primary);
      border: var(--size-border) solid var(--color-border); flex: 1 1 0; opacity: var(--opacity-disabled);
      width: 100%; inset: 0; transform: translateX(-50%) rotate(90deg); grid-template-columns: 1fr auto; }`;
    expect(findCssViolations(css)).toEqual([]);
  });

  it('accepts calc() over tokens with unitless factors', () => {
    expect(findCssViolations('.a { margin: calc(-1 * var(--space-1)); }')).toEqual([]);
  });

  it('rejects literal colours', () => {
    expect(values('.a { color: #fff; }')).toEqual(['#fff']);
    expect(values('.a { background: rgba(0, 0, 0, 0.5); }')).toEqual(['rgba(']);
    expect(values('.a { color: white; }')).toEqual(['white']);
  });

  it('rejects literal lengths and durations', () => {
    expect(values('.a { padding: 4px 0.5rem; }')).toEqual(['4px', '0.5rem']);
    expect(values('.a { transition: opacity 100ms; }')).toEqual(['100ms']);
    expect(values('.a { transition: opacity 0.2s; }')).toEqual(['0.2s']);
  });

  it('rejects a literal hidden inside calc()', () => {
    expect(values('.a { width: calc(100% - 12px); }')).toEqual(['12px']);
  });

  it('reports the line of each violation', () => {
    expect(findCssViolations('.a {\n  color: var(--c);\n  gap: 8px;\n}')).toEqual([
      { line: 3, property: 'gap', value: '8px' },
    ]);
  });

  it('ignores comments and media query preludes', () => {
    const css = '/* 4px */ @media (max-width: 1024px) { .a { display: none; } }';
    expect(findCssViolations(css)).toEqual([]);
  });

  it('does not mistake a token name for a literal', () => {
    expect(findCssViolations('.a { gap: var(--space-0-5); font: var(--font-body); }')).toEqual([]);
  });
});

describe('findSourceViolations', () => {
  it('rejects colour literals in component source', () => {
    expect(
      findSourceViolations(`<div style={{ color: '#ff0000' }} />`).map((v) => v.value),
    ).toEqual(['#ff0000']);
    expect(findSourceViolations('const c = "rgb(0, 0, 0)";').map((v) => v.value)).toEqual(['rgb(']);
  });

  it('accepts token references and element ids', () => {
    expect(
      findSourceViolations(`<a href="#main" style={{ color: 'var(--color-primary)' }} />`),
    ).toEqual([]);
  });
});

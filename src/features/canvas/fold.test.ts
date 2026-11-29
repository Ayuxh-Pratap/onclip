import { describe, expect, it } from 'vitest';
import { foldStyle } from './fold';

const group = { natural: 108, shownMargin: -1, hiddenMargin: -4 };

describe('foldStyle', () => {
  it('is the natural width, opaque, at its resting margin when shown', () => {
    expect(foldStyle(1, group)).toEqual({ width: 108, opacity: 1, marginInlineStart: -1 });
  });

  it('is no width, transparent, and swallows the toolbar gap when folded', () => {
    expect(foldStyle(0, group)).toEqual({ width: 0, opacity: 0, marginInlineStart: -4 });
  });

  it('moves the width and margin linearly and eases the opacity', () => {
    const half = foldStyle(0.5, group);
    expect(half.width).toBe(54);
    expect(half.marginInlineStart).toBe(-2.5);
    expect(half.opacity).toBe(0.5);
    expect(foldStyle(0.25, group).opacity).toBeCloseTo(0.15625);
  });

  it('never paints a spring overshoot', () => {
    expect(foldStyle(1.04, group)).toEqual(foldStyle(1, group));
    expect(foldStyle(-0.04, group)).toEqual(foldStyle(0, group));
  });
});

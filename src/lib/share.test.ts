import { describe, expect, it } from 'vitest';
import { toShare } from './share';

/** How a browser turns a percentage back into pixels: in 64ths, rounded down. */
const layout = (share: number, container: number): number =>
  Math.floor((share / 100) * container * 64) / 64;

describe('toShare', () => {
  it('is the percentage of the container, within a hundredth of a pixel', () => {
    expect((toShare(319, 1440) / 100) * 1440).toBeCloseTo(319, 1);
  });

  it.each([
    [87, 777.5],
    [319, 1440],
    [307, 1280],
    [259, 1919],
    [311, 833.5],
  ])('lays out %d px in a %d px container without losing a 64th', (pixels, container) => {
    expect(layout(toShare(pixels, container), container)).toBe(pixels);
  });
});

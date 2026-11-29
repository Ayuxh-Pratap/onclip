import { describe, expect, it } from 'vitest';
import { planStickyPass } from './sticky-plan';

const height = (value: number) => () => value;

describe('planStickyPass', () => {
  it('pins nothing while every prompt is below the pin line', () => {
    expect(planStickyPass([40, 300], height(56))).toEqual({ pinned: -1, scrim: 0, lift: null });
  });

  it('pins a prompt once its top reaches 8px from the top', () => {
    expect(planStickyPass([8, 300], height(56))).toEqual({ pinned: 0, scrim: 0, lift: null });
  });

  it('pins the last prompt that has been passed', () => {
    expect(planStickyPass([-900, -400, -100, 500], height(56)).pinned).toBe(2);
  });

  it('ramps the scrim over the first 40px of travel', () => {
    expect(planStickyPass([-12, 300], height(56)).scrim).toBeCloseTo(0.5);
    expect(planStickyPass([-32, 300], height(56)).scrim).toBe(1);
    expect(planStickyPass([-500, 300], height(56)).scrim).toBe(1);
  });

  it('lets the next prompt push the pinned one up, keeping an 8px gap', () => {
    // The pinned row occupies 8..64; the next one arriving at 60 is inside 64 + 8.
    expect(planStickyPass([-100, 60], height(56)).lift).toBe(60 - 8 - 56 - 8);
  });

  it('does not lift while the next prompt is still clear', () => {
    expect(planStickyPass([-100, 72], height(56)).lift).toBeNull();
  });

  it('has nothing to lift the final prompt', () => {
    expect(planStickyPass([-100], height(56))).toEqual({ pinned: 0, scrim: 1, lift: null });
  });

  it('measures only the pinned row', () => {
    const asked: number[] = [];
    planStickyPass([-100, -50, 400], (index) => {
      asked.push(index);
      return 56;
    });
    expect(asked).toEqual([1]);
  });
});

import { describe, expect, it } from 'vitest';
import { createSpring, settle, smoothstep, stepSpring } from './spring';

describe('stepSpring', () => {
  it('moves toward the target and reports rest only when settled', () => {
    const spring = createSpring(1);
    spring.target = 0;
    expect(stepSpring(spring, 1 / 60)).toBe(false);
    expect(spring.value).toBeLessThan(1);
    expect(spring.value).toBeGreaterThan(0);
  });

  it('settles on the target within a second at 60 frames a second', () => {
    const spring = createSpring(1);
    spring.target = 0;
    const frames = settle(spring, 1 / 60, 60);
    expect(frames).toBeLessThan(60);
    expect(Math.abs(spring.value)).toBeLessThan(0.002);
  });

  it('is nearly critically damped: it overshoots by less than 1%', () => {
    const spring = createSpring(0);
    spring.target = 1;
    let peak = 0;
    for (let i = 0; i < 240; i += 1) {
      stepSpring(spring, 1 / 120);
      peak = Math.max(peak, spring.value);
    }
    expect(peak).toBeLessThan(1.01);
  });

  it('keeps its velocity when retargeted mid-flight', () => {
    const spring = createSpring(0);
    spring.target = 1;
    for (let i = 0; i < 5; i += 1) stepSpring(spring, 1 / 60);
    const moving = spring.velocity;
    spring.target = 0;
    expect(spring.velocity).toBe(moving);
    expect(moving).toBeGreaterThan(0);
  });

  it('loosens the rest test for pixel values with scale', () => {
    const spring = { value: 100.1, velocity: 0, target: 100 };
    expect(stepSpring({ ...spring }, 0, 1)).toBe(false);
    expect(stepSpring({ ...spring }, 0, 0.01)).toBe(true);
  });
});

describe('smoothstep', () => {
  it('eases between 0 and 1 and clamps outside', () => {
    expect(smoothstep(0)).toBe(0);
    expect(smoothstep(0.5)).toBe(0.5);
    expect(smoothstep(1)).toBe(1);
    expect(smoothstep(-1)).toBe(0);
    expect(smoothstep(2)).toBe(1);
    expect(smoothstep(0.25)).toBeCloseTo(0.15625);
  });
});

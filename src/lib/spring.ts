// Ported from Onlook Studio, apps/studio/src/renderer/src/canvas/spring.ts (Apache-2.0).
import { tokens } from '@/design-system/tokens';

const { stiffness, damping, rest } = tokens.spring;

export interface Spring {
  value: number;
  velocity: number;
  target: number;
}

export const createSpring = (value: number): Spring => ({ value, velocity: 0, target: value });

/** Advances the spring by `dt` seconds. True once settled. `scale` loosens the rest test for pixel values. */
export function stepSpring(spring: Spring, dt: number, scale = 1): boolean {
  const force = -stiffness * (spring.value - spring.target) - damping * spring.velocity;
  spring.velocity += force * dt;
  spring.value += spring.velocity * dt;
  return (
    Math.abs(spring.value - spring.target) * scale < rest &&
    Math.abs(spring.velocity) * scale < rest * 10
  );
}

/** Steps until settled or `maxFrames`; returns the frames taken. */
export function settle(spring: Spring, dt: number, maxFrames: number): number {
  let frames = 0;
  while (frames < maxFrames) {
    frames += 1;
    if (stepSpring(spring, dt)) break;
  }
  return frames;
}

export function smoothstep(value: number): number {
  const c = Math.max(0, Math.min(1, value));
  return c * c * (3 - 2 * c);
}

/** The longest frame the spring integrates in one step, so a background tab cannot blow it up. */
export const MAX_FRAME_SECONDS = 0.032;

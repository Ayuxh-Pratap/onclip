'use client';

// Ported from Onlook Studio, apps/studio/src/renderer/src/canvas/spring.ts (Apache-2.0).
import { useEffect, useLayoutEffect, useRef } from 'react';
import { prefersReducedMotion } from './reduced-motion';
import { createSpring, MAX_FRAME_SECONDS, stepSpring, type Spring } from './spring';

/**
 * Drives `paint` toward `target` on the design system's spring. The spring outlives a change of
 * target, so a reversal keeps its velocity. With reduced motion, the value lands at once.
 */
export function useSpring(target: number, paint: (value: number) => void): void {
  const spring = useRef<Spring | null>(null);
  const paintRef = useRef(paint);

  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  useEffect(() => {
    if (spring.current === null || prefersReducedMotion()) {
      spring.current = createSpring(target);
      paintRef.current(target);
      return undefined;
    }
    spring.current.target = target;
    let frame = 0;
    let last: number | undefined;
    const tick = (now: number): void => {
      const current = spring.current;
      if (current === null) return;
      const dt = Math.min(MAX_FRAME_SECONDS, (now - (last ?? now)) / 1000);
      last = now;
      const settled = stepSpring(current, dt);
      paintRef.current(settled ? current.target : current.value);
      if (!settled) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
}

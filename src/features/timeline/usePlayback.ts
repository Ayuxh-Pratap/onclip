'use client';

import { useEffect } from 'react';
import { useTimeline, useTimelineStoreApi } from './TimelineProvider';

/** The playback clock: while playing, moves the playhead on by the time each frame took. */
export function usePlayback(): void {
  const store = useTimelineStoreApi();
  const playing = useTimeline((state) => state.playing);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number): void => {
      store.getState().advance((now - last) / 1000);
      last = now;
      if (store.getState().playing) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, store]);
}

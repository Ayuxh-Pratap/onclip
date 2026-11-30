// J, K and L, as editors use them: the playback rate after each key.

/** The fastest either way. */
const FASTEST = 4;

/**
 * L plays forward, then 2× and 4×; J plays backward the same way; a key against the direction
 * playing turns it round at 1×; K stops.
 */
export function nextRate(rate: number, key: 'j' | 'k' | 'l'): number {
  if (key === 'k') return 0;
  const direction = key === 'l' ? 1 : -1;
  if (Math.sign(rate) !== direction) return direction;
  return direction * Math.min(FASTEST, Math.abs(rate) * 2);
}

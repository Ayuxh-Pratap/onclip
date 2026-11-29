// Ported from Onlook Studio, packages/chat-ui/src/useStickyUserMessage.ts (Apache-2.0).
import { tokens } from '@/design-system/tokens';

const { pinTop, pinGap, pinRamp } = tokens.layout;

export interface StickyPlan {
  /** The row to pin, or -1 when no prompt has been passed. */
  pinned: number;
  /** How opaque the scrim behind the pinned row is, 0 to 1. */
  scrim: number;
  /** How far the next prompt has pushed the pinned row up, or null when it is not yet touching. */
  lift: number | null;
}

/**
 * Decides which user prompt pins to the top of the transcript. Measurements in, decision out:
 * `tops` are each prompt's top relative to the scroller's visible top, in document order.
 */
export function planStickyPass(
  tops: readonly number[],
  heightOf: (index: number) => number,
): StickyPlan {
  let pinned = -1;
  for (let index = 0; index < tops.length; index += 1) {
    const top = tops[index];
    if (top !== undefined && top <= pinTop) pinned = index;
    else break;
  }
  const pinnedTop = tops[pinned];
  if (pinned === -1 || pinnedTop === undefined) return { pinned: -1, scrim: 0, lift: null };

  const scrim = Math.min(1, Math.max(0, (pinTop - pinnedTop) / pinRamp));
  const nextTop = tops[pinned + 1];
  if (nextTop === undefined) return { pinned, scrim, lift: null };

  const height = heightOf(pinned);
  const lift = nextTop < pinTop + height + pinGap ? nextTop - pinGap - height - pinTop : null;
  return { pinned, scrim, lift };
}

// Ported from Onlook Studio, apps/studio/src/renderer/src/canvas/CanvasToolbar.tsx (the
// Collapse part) (Apache-2.0).
import { smoothstep } from '@/lib/spring';

export interface FoldGeometry {
  /** The group's width when fully shown, in pixels. */
  natural: number;
  shownMargin: number;
  /** Negative the toolbar's gap, so a folded group leaves no space behind. */
  hiddenMargin: number;
}

export interface FoldStyle {
  width: number;
  opacity: number;
  marginInlineStart: number;
}

/** How a toolbar group looks when it is `shown` of the way open (0 folded, 1 shown). */
export function foldStyle(shown: number, geometry: FoldGeometry): FoldStyle {
  const c = Math.max(0, Math.min(1, shown));
  return {
    width: geometry.natural * c,
    opacity: smoothstep(c),
    marginInlineStart: geometry.hiddenMargin + (geometry.shownMargin - geometry.hiddenMargin) * c,
  };
}

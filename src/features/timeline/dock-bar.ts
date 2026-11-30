// How the dock bar lays itself out at a width. Pure: no React, no DOM.
import { tokens } from '@/design-system/tokens';

export interface DockBarLayout {
  /** Play sits in the middle of the bar; otherwise it follows the start group. */
  centred: boolean;
  /** The zoom slider and its − and + show; otherwise Fit and the keys still zoom. */
  zoom: boolean;
}

/**
 * The bar's layout at `width` pixels. Play stays centred while both sides fit around it; below
 * that it moves next to the start group, and below the next width the zoom slider and its − and + give way.
 * A width of 0 means not measured yet, and keeps the wide layout.
 */
export function dockBarLayout(width: number): DockBarLayout {
  if (width <= 0) return { centred: true, zoom: true };
  return {
    centred: width >= tokens.layout.dockBarCentred,
    zoom: width >= tokens.layout.dockBarZoomSlider,
  };
}

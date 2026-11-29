// Ported from Onlook Studio (Apache-2.0): packages/events/src/panels.ts (limits and defaults),
// apps/studio/src/renderer/src/panels/useSwitchClearance.ts and canvas/panelCover.ts.
import { tokens } from '@/design-system/tokens';

const { layout } = tokens;

export type PanelId = 'sidebar' | 'chat';
export type PanelWidths = Record<PanelId, number>;

export const PANEL_DEFAULTS: PanelWidths = { sidebar: layout.sidebar, chat: layout.chat };

export const PANEL_LIMITS: Record<PanelId, { min: number; max: number }> = {
  sidebar: { min: layout.sidebarMin, max: layout.sidebarMax },
  chat: { min: layout.chatMin, max: layout.chatMax },
};

/** The Design/Preview switch's edges in window pixels. */
export interface SwitchBox {
  left: number;
  right: number;
}

/**
 * The widest a panel may be: its stored maximum, or less when that would bring it within the
 * clearance gap of the Design/Preview switch. Never below the panel's minimum.
 */
export function panelMax(panel: PanelId, switchBox: SwitchBox | null, windowWidth: number): number {
  const limits = PANEL_LIMITS[panel];
  if (switchBox === null) return limits.max;
  const clearance =
    panel === 'chat'
      ? windowWidth - switchBox.right - layout.clearanceGap
      : switchBox.left - layout.clearanceGap - layout.rail;
  return Math.max(limits.min, Math.min(limits.max, clearance));
}

/**
 * Rounded, because a panel is a whole number of pixels. A fractional clearance rounds to the
 * nearest pixel, as Onlook's does.
 */
export function clampPanelWidth(panel: PanelId, width: number, max: number): number {
  return Math.round(Math.min(max, Math.max(PANEL_LIMITS[panel].min, width)));
}

/** How much of the canvas the panels cover, in window pixels. An overlay inset: the canvas keeps its full size. */
export interface PanelCover {
  start: number;
  end: number;
}

export function panelCover(
  widths: PanelWidths,
  hidden: { left: boolean; right: boolean },
): PanelCover {
  return {
    start: hidden.left ? 0 : layout.rail + widths.sidebar,
    end: hidden.right ? 0 : widths.chat,
  };
}

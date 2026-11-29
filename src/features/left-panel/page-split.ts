// Ported from Onlook Studio, apps/studio/src/renderer/src/sidebar/pageSplit.ts (Apache-2.0).
import { tokens } from '@/design-system/tokens';

/** A section's header and one row: under this a drag would hide a section. */
export const SECTION_FLOOR = tokens.layout.sectionFloor;

/** The most of the panel the Pages section hugs into while no split is stored. */
export const PAGES_SHARE = tokens.layout.pagesShare;

export type PagesSectionBox =
  /** Content height, capped: the Designs list keeps whatever the rows do not need. */
  { kind: 'hug'; maxHeight: number } | { kind: 'fixed'; height: number };

/** A panel too short for both floors gives the Pages section its row and lets the Designs list scroll. */
export function clampPagesHeight(height: number, panelHeight: number): number {
  return Math.min(
    Math.max(height, SECTION_FLOOR),
    Math.max(SECTION_FLOOR, panelHeight - SECTION_FLOOR),
  );
}

export function pagesSectionBox(
  storedHeight: number | undefined,
  panelHeight: number,
): PagesSectionBox {
  if (storedHeight === undefined) {
    return {
      kind: 'hug',
      maxHeight: clampPagesHeight(Math.round(panelHeight * PAGES_SHARE), panelHeight),
    };
  }
  return { kind: 'fixed', height: clampPagesHeight(storedHeight, panelHeight) };
}

/** The height the Pages section needs to show every row: its header, the rows, and the list's foot padding. */
export function pagesContentHeight(rows: number): number {
  return tokens.layout.sectionHeader + rows * tokens.layout.row + tokens.space['3'];
}

/** The Pages section's height in pixels: what was dragged, or its content up to the hug limit. */
export function pagesHeight(
  storedHeight: number | undefined,
  panelHeight: number,
  contentHeight: number,
): number {
  const box = pagesSectionBox(storedHeight, panelHeight);
  return box.kind === 'fixed' ? box.height : Math.min(contentHeight, box.maxHeight);
}

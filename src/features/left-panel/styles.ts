import { cn } from '@/lib/cn';

/** Class names the left panel's views share: a titled section holding a list of rows. */

export const SECTION = 'flex min-h-0 flex-col';

export const SECTION_HEADER =
  'flex h-section-header flex-none items-center justify-between px-4-5 pt-4 pb-3';

/** A header with an icon button at its end sits closer to the edge. */
export const SECTION_HEADER_WITH_ACTION = cn(SECTION_HEADER, 'pe-2-5');

export const SECTION_TITLE = 'm-0 text-label';

export const LIST = 'm-0 min-h-0 flex-1 list-none overflow-y-auto px-2-5 pt-0 pb-3';

/**
 * One row of a list. The transparent block borders keep neighbouring rows' grounds apart.
 * It brightens under the pointer and is filled while it is the current page or is pressed.
 */
export const ROW = cn(
  'flex h-row w-full cursor-pointer items-center justify-start gap-2 px-2 py-1-5',
  'rounded-sm border-x-0 border-y-(length:--spacing-rule) border-transparent bg-transparent bg-clip-padding',
  'text-start text-row text-text-tertiary',
  'transition-[background-color,color] motion-state-change motion-reduce:transition-none',
  'not-data-disabled:hover:bg-fill-hover not-data-disabled:hover:text-text-primary',
  'aria-[current=page]:bg-fill-selected aria-[current=page]:text-text-primary',
  'data-pressed:bg-fill-selected data-pressed:text-text-primary data-pressed:hover:bg-fill-selected',
);

export const ROW_NAME = 'truncate';

'use client';

import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaCorner as ScrollAreaCornerRoot,
  ScrollAreaScrollbar as ScrollAreaScrollbarRoot,
  ScrollAreaScrollToEnd as ScrollAreaScrollToEndRoot,
  ScrollAreaThumb as ScrollAreaThumbRoot,
  ScrollAreaViewport as ScrollAreaViewportRoot,
} from '@ui-sdk/react/scroll-area';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/**
 * UI SDK's Scroll Area, without the frame its default stylesheet draws. With `stickToEnd` it
 * opens at its end and follows new content until the reader scrolls away. Native scrollbars are
 * hidden everywhere (app/globals.css); put a `ScrollAreaScrollbar` with a `ScrollAreaThumb` in for
 * each axis that scrolls.
 */
export { ScrollAreaContent } from '@ui-sdk/react/scroll-area';

export function ScrollArea({ className, ...props }: Styled<typeof ScrollAreaRoot>) {
  return <ScrollAreaRoot {...props} className={cn('relative rounded-none border-0', className)} />;
}

export function ScrollAreaViewport({ className, ...props }: Styled<typeof ScrollAreaViewportRoot>) {
  return (
    <ScrollAreaViewportRoot
      {...props}
      className={cn(
        // Positioned: content measured from the viewport (a pinned row) uses it as its origin.
        'relative size-full overflow-y-auto outline-none',
        className,
      )}
    />
  );
}

/** The button that returns to the end. It carries `data-visible` while the reader is away from it. */
export function ScrollAreaScrollToEnd({
  variant = 'inverse',
  size,
  className,
  ...props
}: Styled<typeof ScrollAreaScrollToEndRoot> & ControlStyle) {
  return (
    <ScrollAreaScrollToEndRoot
      {...props}
      className={controlClass(
        { variant, size },
        cn(
          'pointer-events-none rounded-full opacity-(--opacity-hidden) shadow-float',
          'transition-opacity motion-state-change motion-reduce:transition-none',
          'data-visible:pointer-events-auto data-visible:opacity-100',
          className,
        ),
      )}
    />
  );
}

/**
 * A thin track over the edge of the content, shown while the pointer is over the area or while
 * it scrolls. Pass `orientation`; it is vertical by default.
 */
export function ScrollAreaScrollbar({
  className,
  ...props
}: Styled<typeof ScrollAreaScrollbarRoot>) {
  return (
    <ScrollAreaScrollbarRoot
      {...props}
      className={cn(
        'visible z-(--layer-float) flex touch-none p-border select-none',
        'opacity-(--opacity-hidden) transition-opacity motion-state-change motion-reduce:transition-none',
        // A hidden track lets presses through to the content under it.
        'pointer-events-none data-visible:pointer-events-auto data-visible:opacity-100',
        'data-[orientation=vertical]:w-scrollbar data-[orientation=horizontal]:h-scrollbar',
        'data-[orientation=vertical]:flex-col data-[orientation=horizontal]:flex-row',
        className,
      )}
    />
  );
}

export function ScrollAreaThumb({ className, ...props }: Styled<typeof ScrollAreaThumbRoot>) {
  return (
    <ScrollAreaThumbRoot
      {...props}
      className={cn(
        'flex-1 rounded-full bg-fill-pressed',
        'transition-[background-color] motion-state-change motion-reduce:transition-none',
        'hover:bg-text-muted data-dragging:bg-text-muted',
        className,
      )}
    />
  );
}

export function ScrollAreaCorner({ className, ...props }: Styled<typeof ScrollAreaCornerRoot>) {
  return <ScrollAreaCornerRoot {...props} className={cn('bg-transparent', className)} />;
}

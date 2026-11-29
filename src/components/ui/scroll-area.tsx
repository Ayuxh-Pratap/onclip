'use client';

import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaScrollToEnd as ScrollAreaScrollToEndRoot,
  ScrollAreaViewport as ScrollAreaViewportRoot,
} from '@ui-sdk/react/scroll-area';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/**
 * UI SDK's Scroll Area, without the frame its default stylesheet draws. With `stickToEnd` it
 * opens at its end and follows new content until the reader scrolls away.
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
        '[scrollbar-color:var(--color-surface-raised)_transparent] [scrollbar-width:thin]',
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

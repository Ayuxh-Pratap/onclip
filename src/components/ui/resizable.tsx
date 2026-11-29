'use client';

import {
  Resizable as ResizableRoot,
  ResizableHandle as ResizableHandleRoot,
  ResizablePanel as ResizablePanelRoot,
} from '@ui-sdk/react/resizable';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/**
 * UI SDK's Resizable, without the frame its default stylesheet draws: a group of panels with
 * handles between them. UI SDK owns the handles' pointer, keyboard and ARIA behaviour. It keeps
 * sizes as shares of the group; a caller that wants pixel sizes puts them back through a
 * controller (see features/editor/SidePanels.tsx).
 */
export { createResizableController } from '@ui-sdk/react/resizable';

export function Resizable({ className, ...props }: Styled<typeof ResizableRoot>) {
  return <ResizableRoot {...props} className={cn('min-h-0 rounded-none border-0', className)} />;
}

export function ResizablePanel({ className, ...props }: Styled<typeof ResizablePanelRoot>) {
  return <ResizablePanelRoot {...props} className={cn('p-0', className)} />;
}

/**
 * The line between two panels. It has no thickness of its own, so it takes no space; UI SDK's
 * stylesheet gives it a wider hit area (`::before`). Draw the visible line on `::after` with
 * `after:` classes, and brighten it with `data-hovering:`, `data-dragging:` and `focus-ring:`.
 */
export function ResizableHandle({ className, ...props }: Styled<typeof ResizableHandleRoot>) {
  return (
    <ResizableHandleRoot
      {...props}
      className={cn(
        "bg-transparent shadow-none after:absolute after:content-['']",
        'after:motion-state-change motion-reduce:after:transition-none',
        className,
      )}
    />
  );
}

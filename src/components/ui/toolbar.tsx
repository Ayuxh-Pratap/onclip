'use client';

import {
  Toolbar as ToolbarRoot,
  ToolbarButton as ToolbarButtonRoot,
  ToolbarSeparator as ToolbarSeparatorRoot,
} from '@ui-sdk/react/toolbar';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/**
 * UI SDK's Toolbar as a floating bar. It is one tab stop; the arrow keys move between its
 * controls. Put `ToolbarButton`, `Toggle`, `ToggleGroup` and `ToolbarSeparator` inside.
 */
export function Toolbar({ className, ...props }: Styled<typeof ToolbarRoot>) {
  return (
    <ToolbarRoot
      {...props}
      className={cn(
        'relative flex items-center gap-1 p-1',
        'rounded-md border-(length:--spacing-border) border-border bg-panel shadow-float',
        className,
      )}
    />
  );
}

export function ToolbarButton({
  variant = 'ghost',
  size,
  className,
  ...props
}: Styled<typeof ToolbarButtonRoot> & ControlStyle) {
  return (
    <ToolbarButtonRoot
      {...props}
      // UI SDK's default stylesheet gives toolbar buttons a minimum width and tabular figures.
      className={controlClass({ variant, size }, cn('min-w-0 normal-nums', className))}
    />
  );
}

export function ToolbarSeparator({ className, ...props }: Styled<typeof ToolbarSeparatorRoot>) {
  return (
    <ToolbarSeparatorRoot
      {...props}
      className={cn('m-0 h-icon-xl min-h-0 w-hairline flex-none self-center bg-border', className)}
    />
  );
}

'use client';

import {
  PopoverContent as PopoverContentRoot,
  PopoverTrigger as PopoverTriggerRoot,
} from '@ui-sdk/react/popover';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/** UI SDK's Popover with this design system's surface. `Popover` holds the state. */
export { Popover } from '@ui-sdk/react/popover';

export function PopoverTrigger({
  variant = 'ghost',
  size,
  className,
  ...props
}: Styled<typeof PopoverTriggerRoot> & ControlStyle) {
  return <PopoverTriggerRoot {...props} className={controlClass({ variant, size }, className)} />;
}

/** The popover's surface. Give it a width in `className`, and an `aria-label` if it has no title. */
export function PopoverContent({ className, ...props }: Styled<typeof PopoverContentRoot>) {
  return (
    <PopoverContentRoot
      {...props}
      className={cn(
        'max-w-none gap-0 px-2 py-1-5',
        'rounded-md border-(length:--spacing-border) border-border bg-surface-card shadow-dialog',
        className,
      )}
    />
  );
}

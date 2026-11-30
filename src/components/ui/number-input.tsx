'use client';

import {
  NumberInput as NumberInputRoot,
  NumberInputControl as NumberInputControlRoot,
  NumberInputGroup as NumberInputGroupRoot,
  NumberInputScrubArea as NumberInputScrubAreaRoot,
} from '@ui-sdk/react/number-input';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/** UI SDK's Number Input. Put the scrub area (its unit, like "X") and the group inside. */
export function NumberInput({ className, ...props }: Styled<typeof NumberInputRoot>) {
  return <NumberInputRoot {...props} className={cn('flex min-w-0 gap-0', className)} />;
}

/** The field's box: the scrub area and the input on one filled line. */
export function NumberInputGroup({ className, ...props }: Styled<typeof NumberInputGroupRoot>) {
  return (
    <NumberInputGroupRoot
      {...props}
      className={cn(
        'flex h-control-sm min-w-0 flex-1 items-center gap-1 rounded-sm border-0 bg-fill-hover px-1-5',
        'has-[input:focus]:bg-fill-selected',
        className,
      )}
    />
  );
}

/** The number itself, as bare text in the box. Give it an `aria-label`. */
export function NumberInputControl({ className, ...props }: Styled<typeof NumberInputControlRoot>) {
  return (
    <NumberInputControlRoot
      {...props}
      className={cn(
        'h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-row text-text-primary tabular-nums outline-none',
        className,
      )}
    />
  );
}

/** A unit or a short name before the number; dragging it sideways changes the value. */
export function NumberInputScrubArea({
  className,
  ...props
}: Styled<typeof NumberInputScrubAreaRoot>) {
  return (
    <NumberInputScrubAreaRoot
      {...props}
      className={cn(
        'flex-none cursor-ew-resize text-caption text-text-muted select-none',
        className,
      )}
    />
  );
}

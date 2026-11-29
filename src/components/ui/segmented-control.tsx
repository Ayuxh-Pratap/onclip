'use client';

import {
  SegmentedControl as SegmentedControlRoot,
  SegmentedControlItem as SegmentedControlItemRoot,
} from '@ui-sdk/react/segmented-control';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

type SegmentedControlProps<T extends string> = Omit<
  Parameters<typeof SegmentedControlRoot<T>>[0],
  'className'
> & { className?: string };

/**
 * UI SDK's Segmented Control, without the track its default stylesheet draws: a radio group
 * where one option is always chosen, and the arrow keys choose as they move.
 */
export function SegmentedControl<T extends string = string>({
  className,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <SegmentedControlRoot<T>
      {...(props as Parameters<typeof SegmentedControlRoot<T>>[0])}
      className={cn('flex rounded-none border-0 bg-transparent p-0', className)}
    />
  );
}

export function SegmentedControlItem({
  className,
  ...props
}: Styled<typeof SegmentedControlItemRoot>) {
  return (
    <SegmentedControlItemRoot
      {...props}
      className={cn(
        'h-auto cursor-pointer rounded-none border-0 bg-transparent text-text-tertiary',
        'transition-[color] motion-state-change motion-reduce:transition-none',
        'hover:bg-transparent hover:text-text-primary data-checked:text-text-primary',
        className,
      )}
    />
  );
}

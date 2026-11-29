'use client';

import { Toggle as ToggleRoot, ToggleGroup as ToggleGroupRoot } from '@ui-sdk/react/toggle';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

type ToggleProps = Styled<typeof ToggleRoot> & ControlStyle;

/**
 * UI SDK's Toggle: a button that stays pressed. On its own, pass `pressed` and
 * `onPressedChange` (call `details.cancel()` to refuse a change). Inside a `ToggleGroup`, give
 * it a `value` and let the group decide.
 */
export function Toggle({ variant, size, className, ...props }: ToggleProps) {
  // `m-0`: UI SDK's default stylesheet overlaps the toggles of a group by a pixel.
  return (
    <ToggleRoot {...props} className={controlClass({ variant, size }, cn('m-0', className))} />
  );
}

type ToggleGroupProps<T extends string> = Omit<
  Parameters<typeof ToggleGroupRoot<T>>[0],
  'className'
> & { className?: string };

/**
 * UI SDK's ToggleGroup. For "one is always chosen" (a tool, a view), control `value` and set
 * `deselectable={false}`. It lays nothing out by default: pass the layout in `className`.
 */
export function ToggleGroup<T extends string = string>({
  className,
  ...props
}: ToggleGroupProps<T>) {
  return (
    <ToggleGroupRoot<T>
      {...(props as Parameters<typeof ToggleGroupRoot<T>>[0])}
      className={cn('p-0', className)}
    />
  );
}

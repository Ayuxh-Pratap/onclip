'use client';

import {
  SelectContent as SelectContentRoot,
  SelectItem as SelectItemRoot,
  SelectTrigger as SelectTriggerRoot,
  SelectValue as SelectValueRoot,
} from '@ui-sdk/react/select';
import type { ReactNode } from 'react';
import { tokens } from '@/design-system/tokens';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import { Icon } from './icon';
import { MENU_ITEM, MENU_SURFACE } from './menu';
import type { Styled } from './types';

/**
 * UI SDK's Select with the menu's surface, so a list of choices opens, moves and closes like
 * every other popup. `Select` holds the value and renders nothing of its own.
 */
export { Select } from '@ui-sdk/react/select';

const GAP = tokens.space['1'];

/**
 * The control that opens the list: quiet text with a chevron. UI SDK's default stylesheet gives
 * the trigger a width, a height, a border and a ground, which are reset here.
 */
export function SelectTrigger({
  variant = 'ghost',
  className,
  children,
  ...props
}: Omit<Styled<typeof SelectTriggerRoot>, 'children'> &
  Pick<ControlStyle, 'variant'> & { children?: ReactNode }) {
  return (
    <SelectTriggerRoot
      {...props}
      className={controlClass(
        { variant },
        cn('h-auto min-w-0 gap-0-5 border-0 px-0-5 text-supporting', className),
      )}
    >
      {children}
      <Icon name="chevronDown" size="xs" />
    </SelectTriggerRoot>
  );
}

export function SelectValue({ className, ...props }: Styled<typeof SelectValueRoot>) {
  return <SelectValueRoot {...props} className={cn('tabular-nums', className)} />;
}

export function SelectContent({ className, ...props }: Styled<typeof SelectContentRoot>) {
  return <SelectContentRoot sideOffset={GAP} {...props} className={cn(MENU_SURFACE, className)} />;
}

/** A choice. The chosen one reads in `text.primary` with a check at its trailing edge. */
export function SelectItem({
  className,
  children,
  ...props
}: Omit<Styled<typeof SelectItemRoot>, 'children'> & { children?: ReactNode }) {
  return (
    <SelectItemRoot
      {...props}
      className={cn(MENU_ITEM, 'data-selected:text-text-primary', className)}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <Icon
        name="check"
        size="sm"
        className="ms-auto opacity-(--opacity-hidden) in-data-selected:opacity-100"
      />
    </SelectItemRoot>
  );
}

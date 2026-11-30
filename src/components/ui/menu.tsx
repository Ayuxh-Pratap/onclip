'use client';

import {
  MenuCheckboxItem as MenuCheckboxItemRoot,
  MenuContent as MenuContentRoot,
  MenuContextTrigger as MenuContextTriggerRoot,
  MenuGroup as MenuGroupRoot,
  MenuGroupLabel as MenuGroupLabelRoot,
  MenuItem as MenuItemRoot,
  MenuItemIndicator,
  MenuRadioItem as MenuRadioItemRoot,
  MenuSeparator as MenuSeparatorRoot,
  MenuSubContent as MenuSubContentRoot,
  MenuSubTrigger as MenuSubTriggerRoot,
  MenuTrigger as MenuTriggerRoot,
} from '@ui-sdk/react/menu';
import type { ReactNode } from 'react';
import { tokens } from '@/design-system/tokens';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import { Icon } from './icon';
import type { Styled } from './types';

/**
 * UI SDK's Menu with this design system's surface. The parts keep UI SDK's names, so its
 * documentation applies as written. `Menu`, `MenuSub` and `MenuRadioGroup` hold state and
 * render nothing of their own.
 */
export { Menu, MenuRadioGroup, MenuSub } from '@ui-sdk/react/menu';

const GAP = tokens.space['1'];

type WithLabel<T> = Omit<T, 'children'> & { children: ReactNode };

/** A floating list's surface, shared with Select. */
export const MENU_SURFACE = cn(
  'min-w-menu p-1',
  'rounded-md border-(length:--spacing-border) border-border bg-scrim shadow-float',
  'text-body text-text-secondary',
  'origin-(--transform-origin) transition-[opacity,scale] motion-surface-enter',
  'data-starting-style:scale-(--scale-pop) data-starting-style:opacity-(--opacity-hidden)',
  'data-ending-style:scale-(--scale-pop) data-ending-style:opacity-(--opacity-hidden)',
  'data-ending-style:motion-surface-exit motion-reduce:transition-none',
);

/** A row in a floating list, shared with Select. */
export const MENU_ITEM = cn(
  'flex h-control-lg min-h-0 w-full cursor-default items-center gap-2 px-2 py-1-5',
  'rounded-sm border-0 bg-transparent text-start text-body text-text-secondary',
  'data-highlighted:bg-fill-hover data-highlighted:text-text-primary',
  'data-open:bg-fill-hover data-open:text-text-primary',
  'data-checked:text-text-primary data-disabled:opacity-(--opacity-disabled)',
  // UI SDK's default stylesheet draws a chevron on a submenu trigger; ours has an icon.
  'after:content-none',
  // The `shortcut` prop's text, pushed to the far edge.
  '[&_[data-slot=menu-shortcut]]:ms-auto [&_[data-slot=menu-shortcut]]:ps-4',
  '[&_[data-slot=menu-shortcut]]:text-supporting [&_[data-slot=menu-shortcut]]:text-text-tertiary',
);

const LABEL = 'min-w-0 flex-1 truncate';
// `static`: UI SDK's default stylesheet places the indicator absolutely, at the row's start.
const TRAILING = 'static ms-auto inline-flex flex-none';

/** The control that opens the menu. Give it an `aria-label` when it holds only an icon. */
export function MenuTrigger({
  variant = 'ghost',
  size,
  className,
  ...props
}: Styled<typeof MenuTriggerRoot> & ControlStyle) {
  return <MenuTriggerRoot {...props} className={controlClass({ variant, size }, className)} />;
}

export function MenuContent({ className, ...props }: Styled<typeof MenuContentRoot>) {
  return <MenuContentRoot sideOffset={GAP} {...props} className={cn(MENU_SURFACE, className)} />;
}

export function MenuSubContent({ className, ...props }: Styled<typeof MenuSubContentRoot>) {
  return <MenuSubContentRoot sideOffset={GAP} {...props} className={cn(MENU_SURFACE, className)} />;
}

export function MenuItem({ className, ...props }: Styled<typeof MenuItemRoot>) {
  return <MenuItemRoot {...props} className={cn(MENU_ITEM, className)} />;
}

/** The row that opens a submenu, with a chevron at its end. */
export function MenuSubTrigger({
  className,
  children,
  ...props
}: WithLabel<Styled<typeof MenuSubTriggerRoot>>) {
  return (
    <MenuSubTriggerRoot {...props} className={cn(MENU_ITEM, className)}>
      <span className={LABEL}>{children}</span>
      <Icon name="chevronRight" size="md" className={TRAILING} />
    </MenuSubTriggerRoot>
  );
}

/** One choice of a `MenuRadioGroup`, with a check at its end while chosen. */
export function MenuRadioItem({
  className,
  children,
  ...props
}: WithLabel<Styled<typeof MenuRadioItemRoot>>) {
  return (
    <MenuRadioItemRoot {...props} className={cn(MENU_ITEM, className)}>
      <span className={LABEL}>{children}</span>
      <MenuItemIndicator className={TRAILING}>
        <Icon name="check" size="md" />
      </MenuItemIndicator>
    </MenuRadioItemRoot>
  );
}

export function MenuSeparator({ className, ...props }: Styled<typeof MenuSeparatorRoot>) {
  return (
    <MenuSeparatorRoot
      {...props}
      className={cn('-mx-1 my-0-5 h-hairline bg-hairline', className)}
    />
  );
}

/** A group of items. A group that follows another is set off by a line. */
export function MenuGroup({ className, ...props }: Styled<typeof MenuGroupRoot>) {
  return (
    <MenuGroupRoot
      {...props}
      className={cn(
        '[[data-slot=menu-group]+&]:mt-1 [[data-slot=menu-group]+&]:pt-1',
        '[[data-slot=menu-group]+&]:border-t-(length:--spacing-border) [[data-slot=menu-group]+&]:border-border',
        className,
      )}
    />
  );
}

export function MenuGroupLabel({ className, ...props }: Styled<typeof MenuGroupLabelRoot>) {
  return (
    <MenuGroupLabelRoot
      {...props}
      className={cn('px-2 pt-2 pb-1 text-hint text-text-tertiary', className)}
    />
  );
}

/** One setting that turns on and off, with a check at its end while on. The menu stays open. */
export function MenuCheckboxItem({
  className,
  children,
  ...props
}: WithLabel<Styled<typeof MenuCheckboxItemRoot>>) {
  return (
    <MenuCheckboxItemRoot {...props} className={cn(MENU_ITEM, className)}>
      <span className={LABEL}>{children}</span>
      <MenuItemIndicator className={TRAILING}>
        <Icon name="check" size="md" />
      </MenuItemIndicator>
    </MenuCheckboxItemRoot>
  );
}

/**
 * An area whose right-click, long press, Shift+F10 or context-menu key opens the menu. It has no
 * look of its own: it wraps what it belongs to. Give it a tab stop when nothing inside has one.
 */
export function MenuContextTrigger({ className, ...props }: Styled<typeof MenuContextTriggerRoot>) {
  return <MenuContextTriggerRoot {...props} className={cn('outline-none', className)} />;
}

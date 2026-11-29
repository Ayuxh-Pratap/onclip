'use client';

import {
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuRadioItem,
  MenuSeparator,
  MenuSubContent,
  MenuSubTrigger,
} from '@ui-sdk/react/menu';
import type { ComponentProps, ElementType, ReactNode } from 'react';
import { Icon } from '@/design-system/icons';
import { tokens } from '@/design-system/tokens';
import { cx } from '@/lib/cx';
import styles from './Menu.module.css';

/**
 * UI SDK's menu parts with this design system's surface. Compose them inside UI SDK's `Menu`
 * and `MenuSub`, which hold the state and are re-exported here for convenience.
 */
export { Menu, MenuRadioGroup, MenuSub, MenuTrigger } from '@ui-sdk/react/menu';

const GAP = tokens.space['1'];

/** A UI SDK part's props, with a plain class name: these wrappers own the styling. */
type Styled<T extends ElementType> = Omit<ComponentProps<T>, 'className'> & {
  className?: string;
};

type WithLabel<T extends ElementType> = Omit<Styled<T>, 'children'> & {
  children: ReactNode;
};

export function MenuSurface({ className, ...props }: Styled<typeof MenuContent>) {
  return <MenuContent sideOffset={GAP} {...props} className={cx(styles.surface, className)} />;
}

export function MenuSubSurface({ className, ...props }: Styled<typeof MenuSubContent>) {
  return <MenuSubContent sideOffset={GAP} {...props} className={cx(styles.surface, className)} />;
}

export function MenuRow({ className, ...props }: Styled<typeof MenuItem>) {
  return <MenuItem {...props} className={cx(styles.item, className)} />;
}

export function MenuSubRow({ className, children, ...props }: WithLabel<typeof MenuSubTrigger>) {
  return (
    <MenuSubTrigger {...props} className={cx(styles.item, className)}>
      <span className={styles.label}>{children}</span>
      <Icon name="chevronRight" size="md" className={styles.trailing} />
    </MenuSubTrigger>
  );
}

export function MenuRadioRow({ className, children, ...props }: WithLabel<typeof MenuRadioItem>) {
  return (
    <MenuRadioItem {...props} className={cx(styles.item, className)}>
      <span className={styles.label}>{children}</span>
      <MenuItemIndicator className={styles.trailing}>
        <Icon name="check" size="md" />
      </MenuItemIndicator>
    </MenuRadioItem>
  );
}

export function MenuRule({ className, ...props }: Styled<typeof MenuSeparator>) {
  return <MenuSeparator {...props} className={cx(styles.rule, className)} />;
}

export function MenuSection({ className, ...props }: Styled<typeof MenuGroup>) {
  return <MenuGroup {...props} className={cx(styles.section, className)} />;
}

export function MenuHeading({ className, ...props }: Styled<typeof MenuGroupLabel>) {
  return <MenuGroupLabel {...props} className={cx(styles.heading, className)} />;
}

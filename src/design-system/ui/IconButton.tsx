'use client';

import { Button } from '@ui-sdk/react/button';
import { Toggle } from '@ui-sdk/react/toggle';
import type { ComponentProps } from 'react';
import { Icon, type IconName, type IconSize } from '@/design-system/icons';
import { cx } from '@/lib/cx';
import styles from './IconButton.module.css';
import { Tip } from './Tip';

type Size = 'lg' | 'md' | 'sm';

const ICON_SIZE: Record<Size, IconSize> = { lg: 'xl', md: 'lg', sm: 'md' };

interface Shared {
  /** The control's name, and its tooltip. */
  label: string;
  icon: IconName;
  size?: Size;
  /** The glyph's size, when it differs from the one its button size implies. */
  iconSize?: IconSize;
  tone?: 'ghost' | 'solid';
  tipSide?: 'top' | 'right' | 'bottom' | 'left';
  /** A shortcut shown in the tooltip. */
  shortcut?: string;
  /** Set to false where something else already describes the control. */
  tip?: boolean;
}

type IconButtonProps = Shared &
  Omit<ComponentProps<typeof Button>, 'children' | 'aria-label' | 'className'> & {
    className?: string;
    /**
     * A control whose feature is not built yet: it keeps its place, its name and its tooltip,
     * stays focusable, and does nothing when pressed.
     */
    unavailable?: boolean;
  };

export function IconButton({
  label,
  icon,
  size = 'lg',
  iconSize,
  tone = 'ghost',
  tipSide,
  shortcut,
  tip = true,
  unavailable = false,
  className,
  ...props
}: IconButtonProps) {
  const button = (
    <Button
      type="button"
      aria-label={label}
      disabled={unavailable || props.disabled}
      focusableWhenDisabled={unavailable || props.focusableWhenDisabled}
      data-unavailable={unavailable ? '' : undefined}
      {...props}
      className={cx(styles.button, styles[size], styles[tone], className)}
    >
      <Icon name={icon} size={iconSize ?? ICON_SIZE[size]} />
    </Button>
  );
  if (!tip) return button;
  return (
    <Tip label={label} side={tipSide} shortcut={shortcut}>
      {button}
    </Tip>
  );
}

type IconToggleProps = Shared &
  Omit<ComponentProps<typeof Toggle>, 'children' | 'aria-label' | 'className'> & {
    className?: string;
  };

/** An icon button that stays pressed: a tool, a view. */
export function IconToggle({
  label,
  icon,
  size = 'lg',
  iconSize,
  tone = 'ghost',
  tipSide,
  shortcut,
  tip = true,
  className,
  ...props
}: IconToggleProps) {
  const toggle = (
    <Toggle
      aria-label={label}
      {...props}
      className={cx(styles.button, styles[size], styles[tone], className)}
    >
      <Icon name={icon} size={iconSize ?? ICON_SIZE[size]} />
    </Toggle>
  );
  if (!tip) return toggle;
  return (
    <Tip label={label} side={tipSide} shortcut={shortcut}>
      {toggle}
    </Tip>
  );
}

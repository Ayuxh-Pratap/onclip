'use client';

import { Button as ButtonRoot } from '@ui-sdk/react/button';
import { controlClass, type ControlSize, type ControlStyle } from './control';
import { Icon, type IconName, type IconSize } from './icon';
import { Tooltip } from './tooltip';
import type { Styled } from './types';

type ButtonProps = Styled<typeof ButtonRoot> &
  ControlStyle & {
    /**
     * A control whose feature is not built yet: it keeps its place, its name and its look,
     * stays focusable, and does nothing when pressed.
     */
    unavailable?: boolean;
  };

/** UI SDK's Button. `variant` picks the look; `className` adds to it or replaces parts of it. */
export function Button({ variant, size, unavailable = false, className, ...props }: ButtonProps) {
  return (
    <ButtonRoot
      disabled={unavailable || props.disabled}
      focusableWhenDisabled={unavailable || props.focusableWhenDisabled}
      data-unavailable={unavailable ? '' : undefined}
      {...props}
      className={controlClass({ variant, size }, className)}
    />
  );
}

const ICON_SIZE: Record<ControlSize, IconSize> = { lg: 'xl', md: 'lg', sm: 'md' };

type IconButtonProps = Omit<ButtonProps, 'children' | 'aria-label' | 'size'> & {
  /** The control's name, and its tooltip. */
  label: string;
  icon: IconName;
  size?: ControlSize;
  /** The glyph's size, when it differs from the one its button size implies. */
  iconSize?: IconSize;
  tipSide?: 'top' | 'right' | 'bottom' | 'left';
  /** A shortcut shown in the tooltip. */
  shortcut?: string;
  /** Set to false where something else already describes the control. */
  tip?: boolean;
};

/** A button that is one icon, named by `label`, with the name as its tooltip. */
export function IconButton({
  label,
  icon,
  size = 'lg',
  iconSize,
  variant = 'ghost',
  tipSide,
  shortcut,
  tip = true,
  ...props
}: IconButtonProps) {
  const button = (
    <Button type="button" aria-label={label} variant={variant} size={size} {...props}>
      <Icon name={icon} size={iconSize ?? ICON_SIZE[size]} />
    </Button>
  );
  if (!tip) return button;
  return (
    <Tooltip label={label} side={tipSide} shortcut={shortcut}>
      {button}
    </Tooltip>
  );
}

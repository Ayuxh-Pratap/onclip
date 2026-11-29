import { cn } from '@/lib/cn';

/**
 * The look shared by everything that is pressed: Button, Toggle, the triggers of Menu and
 * Popover, toolbar buttons. One definition, so they cannot drift apart.
 */
export type ControlVariant = 'plain' | 'ghost' | 'inverse' | 'raised';
export type ControlSize = 'lg' | 'md' | 'sm';

/**
 * Starts every control from nothing: UI SDK's default stylesheet gives button-like parts a
 * height, padding, a border, a ground and a dimmed disabled state, which the variants and the
 * caller's classes then build back up from tokens.
 */
const BASE =
  'inline-flex h-auto items-center justify-center rounded-none border-0 bg-transparent p-0 opacity-100 cursor-pointer';

const VARIANT: Record<ControlVariant, string> = {
  /** No look of its own: the caller styles it. */
  plain: '',
  /** Quiet until hovered, open or pressed: icon buttons, tools, menu triggers. */
  ghost: cn(
    'rounded-sm text-text-tertiary',
    'transition-[background-color,color] motion-state-change motion-reduce:transition-none',
    'not-data-disabled:hover:bg-fill-hover not-data-disabled:hover:text-text-primary',
    'data-open:bg-fill-hover data-open:text-text-primary',
    'data-pressed:bg-fill-pressed data-pressed:text-text-primary data-pressed:hover:bg-fill-pressed',
    'data-disabled:cursor-default data-disabled:opacity-(--opacity-disabled)',
    // A control whose feature is not built keeps the look it will have when it is.
    'data-disabled:data-unavailable:opacity-100',
  ),
  /** The one loud control of a group: Send, Start, Done. */
  inverse: 'bg-inverse text-on-inverse text-body-strong',
  /** Lifted off its ground: the Tips pill, a button over a message. */
  raised: 'bg-surface-raised text-text-primary',
};

const SIZE: Record<ControlSize, string> = {
  lg: 'size-control-lg flex-none',
  md: 'size-control-md flex-none',
  sm: 'size-control-sm flex-none',
};

export interface ControlStyle {
  variant?: ControlVariant;
  /** A square control of this size, for a lone icon. Leave unset for a control with a label. */
  size?: ControlSize;
}

export function controlClass(
  { variant = 'plain', size }: ControlStyle,
  className?: string,
): string {
  return cn(BASE, VARIANT[variant], size === undefined ? undefined : SIZE[size], className);
}

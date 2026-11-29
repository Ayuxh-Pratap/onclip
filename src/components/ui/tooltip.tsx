'use client';

import {
  Tooltip as TooltipRoot,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from '@ui-sdk/react/tooltip';
import type { ReactElement, ReactNode } from 'react';
import { tokens } from '@/design-system/tokens';
import { cn } from '@/lib/cn';

interface TooltipProps {
  /** The hint. It names a trigger that has no name of its own and describes any other. */
  label: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** A shortcut to show beside the label, like "d" or "mod+s". Display only. */
  shortcut?: string;
  disabled?: boolean;
  className?: string;
  /** The control the hint belongs to. It must pass props and its ref to its element. */
  children: ReactElement;
}

const CONTENT = cn(
  'pointer-events-none flex max-w-preview items-center gap-2 px-1-5 py-0-5',
  'rounded-sm border-(length:--spacing-border) border-border bg-surface-card shadow-float',
  'text-hint text-text-primary',
  'origin-(--transform-origin) transition-[opacity,scale] motion-tooltip-enter',
  'data-starting-style:scale-(--scale-pop) data-starting-style:opacity-(--opacity-hidden)',
  'data-ending-style:scale-(--scale-pop) data-ending-style:opacity-(--opacity-hidden)',
  'data-ending-style:duration-(--motion-tooltip-exit-duration)',
  // A tooltip that follows a neighbour's opens at once: the warm timing has no duration.
  'data-instant:motion-tooltip-warm motion-reduce:transition-none',
);

/**
 * UI SDK's Tooltip with this design system's surface and timings: it waits before opening,
 * opens at once while a neighbour's was just open (UI SDK groups tooltips itself), and bridges
 * the gap on the way out. Wrap the control it describes.
 */
export function Tooltip({
  label,
  side = 'top',
  shortcut,
  disabled,
  className,
  children,
}: TooltipProps) {
  return (
    <TooltipRoot
      delay={tokens.motion.tooltipEnter.delay}
      closeDelay={tokens.motion.tooltipExit.delay}
      shortcut={shortcut}
      disabled={disabled}
    >
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={tokens.space['2']} className={cn(CONTENT, className)}>
        {label}
        {shortcut === undefined ? null : <TooltipShortcut className="text-text-tertiary" />}
      </TooltipContent>
    </TooltipRoot>
  );
}

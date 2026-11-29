'use client';

import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from '@ui-sdk/react/tooltip';
import type { ReactElement, ReactNode } from 'react';
import { tokens } from '@/design-system/tokens';
import styles from './Tip.module.css';

interface TipProps {
  /** The hint. It names a trigger that has no name of its own and describes any other. */
  label: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** A shortcut to show beside the label, like "d" or "mod+s". Display only. */
  shortcut?: string;
  disabled?: boolean;
  /** The control the hint belongs to. It must pass props and its ref to its element. */
  children: ReactElement;
}

/**
 * A tooltip with this design system's timings: it waits before opening, opens at once while a
 * neighbour's was just open (UI SDK groups tooltips itself), and bridges the gap on the way out.
 */
export function Tip({ label, side = 'top', shortcut, disabled, children }: TipProps) {
  return (
    <Tooltip
      delay={tokens.motion.tooltipEnter.delay}
      closeDelay={tokens.motion.tooltipExit.delay}
      shortcut={shortcut}
      disabled={disabled}
    >
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={tokens.space['2']} className={styles.tooltip}>
        {label}
        {shortcut === undefined ? null : <TooltipShortcut className={styles.shortcut} />}
      </TooltipContent>
    </Tooltip>
  );
}

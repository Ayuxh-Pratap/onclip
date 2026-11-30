'use client';

import { Switch as SwitchRoot, SwitchThumb as SwitchThumbRoot } from '@ui-sdk/react/switch';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/**
 * UI SDK's Switch: a small pill that fills with `primary` while on, its thumb sliding across.
 * Wrap it and its text in a `<label>`, or give it an `aria-label`.
 */
export function Switch({ className, children, ...props }: Styled<typeof SwitchRoot>) {
  return (
    <SwitchRoot
      {...props}
      className={cn(
        'relative inline-flex h-switch-height w-switch-width flex-none cursor-pointer items-center p-0',
        'rounded-full border-0 bg-fill-pressed',
        'transition-[background-color] motion-state-change motion-reduce:transition-none',
        'data-checked:bg-primary data-disabled:cursor-default data-disabled:opacity-(--opacity-disabled)',
        'focus-ring:outline-(length:--spacing-rule) focus-ring:outline-primary focus-ring:outline-offset-(length:--spacing-border)',
        className,
      )}
    >
      {children ?? <SwitchThumb />}
    </SwitchRoot>
  );
}

export function SwitchThumb({ className, ...props }: Styled<typeof SwitchThumbRoot>) {
  return (
    <SwitchThumbRoot
      {...props}
      className={cn(
        'absolute start-0-5 size-switch-thumb rounded-full bg-text-primary shadow-none',
        'transition-[translate] motion-state-change motion-reduce:transition-none',
        'data-checked:translate-x-(--spacing-switch-travel) data-checked:bg-on-primary',
        'rtl:data-checked:-translate-x-(--spacing-switch-travel)',
        className,
      )}
    />
  );
}

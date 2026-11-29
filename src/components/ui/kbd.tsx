import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** A key cap, for showing a keyboard shortcut. */
export function Kbd({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-icon-md min-w-icon-md items-center justify-center px-1 py-0',
        'rounded-xs border-(length:--spacing-border) border-border bg-fill-key',
        // A thicker lower edge, like the side of a key.
        'border-b-(length:--spacing-rule) border-b-text-muted',
        'font-sans text-key text-text-primary',
        className,
      )}
    >
      {children}
    </kbd>
  );
}

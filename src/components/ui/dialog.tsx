'use client';

import {
  DialogBackdrop,
  DialogClose as DialogCloseRoot,
  DialogContent as DialogContentRoot,
  DialogDescription as DialogDescriptionRoot,
  DialogTitle as DialogTitleRoot,
} from '@ui-sdk/react/dialog';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/**
 * UI SDK's Dialog with this design system's surface. `Dialog` holds the state (`open`,
 * `onOpenChange`); UI SDK traps focus, closes on Escape and returns focus to where it was.
 */
export { Dialog, DialogTrigger } from '@ui-sdk/react/dialog';

/**
 * The dialog's surface, over a scrim. Give it a width in `className`; `backdropClassName` adds to
 * the scrim.
 */
export function DialogContent({
  className,
  backdropClassName,
  children,
  ...props
}: Styled<typeof DialogContentRoot> & { backdropClassName?: string }) {
  return (
    <>
      <DialogBackdrop className={cn('bg-scrim', backdropClassName)} />
      <DialogContentRoot
        {...props}
        className={cn(
          'flex max-h-[calc(100%-var(--spacing-6))] max-w-[calc(100%-var(--spacing-6))] flex-col gap-3 overflow-y-auto p-4',
          'rounded-md border-(length:--spacing-border) border-border bg-surface-card shadow-dialog',
          'text-body text-text-primary',
          className,
        )}
      >
        {children}
      </DialogContentRoot>
    </>
  );
}

export function DialogTitle({ className, ...props }: Styled<typeof DialogTitleRoot>) {
  return <DialogTitleRoot {...props} className={cn('m-0 text-body-strong', className)} />;
}

export function DialogDescription({ className, ...props }: Styled<typeof DialogDescriptionRoot>) {
  return (
    <DialogDescriptionRoot
      {...props}
      className={cn('m-0 text-supporting text-text-secondary', className)}
    />
  );
}

/** The button that closes the dialog. */
export function DialogClose({
  variant = 'inverse',
  size,
  className,
  ...props
}: Styled<typeof DialogCloseRoot> & ControlStyle) {
  return (
    <DialogCloseRoot
      {...props}
      className={controlClass(
        { variant, size },
        cn('h-control-lg self-end rounded-sm px-3', className),
      )}
    />
  );
}

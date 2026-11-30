'use client';

import {
  AlertDialogBackdrop,
  AlertDialogClose as AlertDialogCloseRoot,
  AlertDialogContent as AlertDialogContentRoot,
  AlertDialogDescription as AlertDialogDescriptionRoot,
  AlertDialogTitle as AlertDialogTitleRoot,
} from '@ui-sdk/react/alert-dialog';
import { cn } from '@/lib/cn';
import { controlClass, type ControlStyle } from './control';
import type { Styled } from './types';

/**
 * UI SDK's AlertDialog: a question that must be answered before an action goes on, such as
 * deleting a file in use. `AlertDialog` holds the state (`open`, `onOpenChange`); a press outside
 * leaves it open, Escape closes it.
 */
export { AlertDialog } from '@ui-sdk/react/alert-dialog';

/** The question's surface, over a scrim, the same as a dialog's. Give it a width in `className`. */
export function AlertDialogContent({
  className,
  children,
  ...props
}: Styled<typeof AlertDialogContentRoot>) {
  return (
    <>
      <AlertDialogBackdrop className="bg-scrim" />
      <AlertDialogContentRoot
        {...props}
        className={cn(
          'flex max-w-[calc(100%-var(--spacing-6))] flex-col gap-3 p-4',
          'rounded-md border-(length:--spacing-border) border-border bg-surface-card shadow-dialog',
          'text-body text-text-primary',
          className,
        )}
      >
        {children}
      </AlertDialogContentRoot>
    </>
  );
}

export function AlertDialogTitle({ className, ...props }: Styled<typeof AlertDialogTitleRoot>) {
  return <AlertDialogTitleRoot {...props} className={cn('m-0 text-body-strong', className)} />;
}

export function AlertDialogDescription({
  className,
  ...props
}: Styled<typeof AlertDialogDescriptionRoot>) {
  return (
    <AlertDialogDescriptionRoot
      {...props}
      className={cn('m-0 text-supporting text-text-secondary', className)}
    />
  );
}

/** An answer: it closes the question and reports its `value`. */
export function AlertDialogClose({
  variant = 'plain',
  size,
  className,
  ...props
}: Styled<typeof AlertDialogCloseRoot> & ControlStyle) {
  return (
    <AlertDialogCloseRoot
      {...props}
      className={controlClass({ variant, size }, cn('h-control-lg rounded-sm px-3', className))}
    />
  );
}

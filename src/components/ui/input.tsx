'use client';

import { Input as InputRoot } from '@ui-sdk/react/input';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/**
 * UI SDK's Input as bare text: no box, no focus ring. Put it inside the element that draws the
 * field. `onValueChange` reports the text.
 */
export function Input({ className, ...props }: Styled<typeof InputRoot>) {
  return (
    <InputRoot
      {...props}
      className={cn(
        'h-auto rounded-none border-0 bg-transparent p-0 text-text-primary outline-none',
        'placeholder:text-text-muted',
        className,
      )}
    />
  );
}

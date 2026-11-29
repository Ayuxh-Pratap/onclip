'use client';

import { Textarea as TextareaRoot } from '@ui-sdk/react/textarea';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/**
 * UI SDK's Textarea as bare text: no box, no resize grip, no focus ring. Give it a height in
 * `className`. `onValueChange` reports the text.
 */
export function Textarea({ className, ...props }: Styled<typeof TextareaRoot>) {
  return (
    <TextareaRoot
      {...props}
      className={cn(
        'block w-full resize-none rounded-none border-0 bg-transparent text-text-primary outline-none',
        'placeholder:text-text-muted',
        className,
      )}
    />
  );
}

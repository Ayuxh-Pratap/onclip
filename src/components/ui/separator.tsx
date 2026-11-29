'use client';

import { Separator as SeparatorRoot } from '@ui-sdk/react/separator';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/** UI SDK's Separator as a hairline. Give it a length in `className`. */
export function Separator({ className, ...props }: Styled<typeof SeparatorRoot>) {
  return <SeparatorRoot {...props} className={cn('h-hairline bg-border', className)} />;
}

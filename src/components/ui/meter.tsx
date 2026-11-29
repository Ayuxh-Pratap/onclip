'use client';

import {
  Meter as MeterRoot,
  MeterLabel as MeterLabelRoot,
  MeterValue as MeterValueRoot,
} from '@ui-sdk/react/meter';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

/** UI SDK's Meter as a label over its value: a measurement within a known range. */
export function Meter({ className, ...props }: Styled<typeof MeterRoot>) {
  return <MeterRoot {...props} className={cn('flex min-w-0 flex-col gap-1', className)} />;
}

export function MeterLabel({ className, ...props }: Styled<typeof MeterLabelRoot>) {
  return (
    <MeterLabelRoot {...props} className={cn('text-supporting text-text-secondary', className)} />
  );
}

export function MeterValue({ className, ...props }: Styled<typeof MeterValueRoot>) {
  return (
    <MeterValueRoot
      {...props}
      className={cn('text-body text-text-primary normal-nums', className)}
    />
  );
}

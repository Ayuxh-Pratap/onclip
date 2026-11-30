'use client';

import {
  Slider as SliderRoot,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from '@ui-sdk/react/slider';
import { cn } from '@/lib/cn';
import type { Styled } from './types';

type SliderProps = Omit<Styled<typeof SliderRoot>, 'children'> & {
  /** The slider's name, and its thumb's. */
  label: string;
};

/**
 * UI SDK's Slider with one thumb: a thin track in `border`, filled in `text.secondary`, and a
 * small round thumb. The thumb's hidden range input takes focus, so the ring is drawn on the
 * thumb while it holds keyboard focus. Pass the width in `className`.
 */
export function Slider({ label, className, ...props }: SliderProps) {
  return (
    <SliderRoot {...props} className={cn('w-full min-w-0 flex-row gap-0', className)}>
      <SliderControl className="h-control-sm w-full cursor-pointer">
        <SliderTrack className="h-0-5 w-full rounded-full bg-border">
          <SliderIndicator className="rounded-full bg-text-secondary" />
          <SliderThumb
            aria-label={label}
            className={cn(
              'size-3 rounded-full border-0 bg-text-primary',
              'data-disabled:opacity-(--opacity-disabled)',
              'in-data-[modality=keyboard]:has-focus-visible:outline-(length:--spacing-rule)',
              'in-data-[modality=keyboard]:has-focus-visible:outline-primary',
              'in-data-[modality=keyboard]:has-focus-visible:outline-offset-(length:--spacing-border)',
            )}
          />
        </SliderTrack>
      </SliderControl>
    </SliderRoot>
  );
}

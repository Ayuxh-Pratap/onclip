'use client';

import { Meter, MeterLabel, MeterValue } from '@/components/ui/meter';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { tokens } from '@/design-system/tokens';
import { useChat } from './ChatStoreProvider';
import { formatUsage } from './format';

const RADIUS = 6;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** How full the context window is: a ring that fills, and the numbers on demand. */
export function UsageMeter() {
  const usage = useChat((state) => state.usage);
  const { percent, detail } = formatUsage(usage);

  return (
    <Popover>
      <PopoverTrigger aria-label="Context and plan usage" size="md" className="mx-0-5">
        <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className="size-icon-lg">
          <circle
            cx="9"
            cy="9"
            r={RADIUS}
            className="stroke-text-muted stroke-(length:--spacing-rule)"
          />
          <circle
            cx="9"
            cy="9"
            r={RADIUS}
            className="stroke-current stroke-(length:--spacing-rule)"
            strokeDasharray={`${(percent / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            transform="rotate(-90 9 9)"
          />
        </svg>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Context and plan usage"
        side="top"
        align="end"
        sideOffset={tokens.space['1']}
        className="w-usage"
      >
        <Meter value={percent}>
          <MeterLabel>Context window</MeterLabel>
          <MeterValue>{() => detail}</MeterValue>
        </Meter>
      </PopoverContent>
    </Popover>
  );
}

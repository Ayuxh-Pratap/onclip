'use client';

import { Meter, MeterLabel, MeterValue } from '@ui-sdk/react/meter';
import { Popover, PopoverContent, PopoverTrigger } from '@ui-sdk/react/popover';
import { tokens } from '@/design-system/tokens';
import styles from './Chat.module.css';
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
      <PopoverTrigger aria-label="Context and plan usage" className={styles.usage}>
        <svg aria-hidden="true" viewBox="0 0 18 18" fill="none" className={styles.usageRing}>
          <circle cx="9" cy="9" r={RADIUS} className={styles.usageTrack} />
          <circle
            cx="9"
            cy="9"
            r={RADIUS}
            className={styles.usageFill}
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
        className={styles.usagePanel}
      >
        <Meter value={percent} className={styles.usageMeter}>
          <MeterLabel className={styles.usageLabel}>Context window</MeterLabel>
          <MeterValue className={styles.usageDetail}>{() => detail}</MeterValue>
        </Meter>
      </PopoverContent>
    </Popover>
  );
}

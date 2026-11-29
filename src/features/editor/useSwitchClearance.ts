'use client';

import { useEffect, useState } from 'react';
import type { SwitchBox } from './panels';

/** Marks the element whose edges the side panels must stay clear of. */
export const MODE_SWITCH_ATTRIBUTE = 'data-mode-switch';

/**
 * The Design/Preview switch's measured edges, so neither side panel can be dragged under it.
 * Null until the switch is on screen. Re-measured when the window or the switch changes size.
 */
export function useSwitchClearance(): SwitchBox | null {
  const [box, setBox] = useState<SwitchBox | null>(null);

  useEffect(() => {
    const element = document.querySelector(`[${MODE_SWITCH_ATTRIBUTE}]`);
    const measure = (): void => {
      const rect = element?.getBoundingClientRect();
      if (rect === undefined || rect.width === 0) return;
      setBox((previous) =>
        previous !== null && previous.left === rect.left && previous.right === rect.right
          ? previous
          : { left: rect.left, right: rect.right },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (element !== null) observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return box;
}

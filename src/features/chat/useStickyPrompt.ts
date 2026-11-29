'use client';

// Ported from Onlook Studio, packages/chat-ui/src/useStickyUserMessage.ts (Apache-2.0).
import { useEffect, type RefObject } from 'react';
import { tokens } from '@/design-system/tokens';
import { planStickyPass } from './sticky-plan';

const PIN_TOP = tokens.layout.pinTop;
const PROMPTS = '[data-role="user"]';

/** A row's layout position inside the scroller; a transform never moves it. */
function flowTop(row: HTMLElement, scroller: HTMLElement): number {
  let top = 0;
  let node: HTMLElement | null = row;
  while (node !== null && node !== scroller) {
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return top;
}

function clear(row: HTMLElement): void {
  row.style.position = '';
  row.style.top = '';
  row.style.removeProperty('--stuck');
  row.removeAttribute('data-stuck');
}

/**
 * Pins the last prompt the reader has scrolled past to the top of the transcript, one at a time:
 * the next prompt pushes it out. A hook rather than `position: sticky` in a stylesheet, because
 * plain sticky leaves every passed prompt stuck and stacked.
 */
export function useStickyPrompt(scrollerRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;

    const apply = (): void => {
      const rows = [...scroller.querySelectorAll<HTMLElement>(PROMPTS)];
      // A stuck row reports the pin line, not where it would sit: put it back in flow to measure.
      for (const row of rows) {
        if (!row.hasAttribute('data-stuck')) continue;
        row.style.position = 'relative';
        row.style.top = '';
      }
      const scrollTop = scroller.scrollTop;
      const tops = rows.map((row) => flowTop(row, scroller) - scrollTop);
      const plan = planStickyPass(tops, (index) => rows[index]?.offsetHeight ?? 0);

      rows.forEach((row, index) => {
        if (index !== plan.pinned) {
          clear(row);
          return;
        }
        const top = tops[index] ?? 0;
        row.style.position = plan.lift === null ? 'sticky' : 'relative';
        row.style.top = `${plan.lift === null ? PIN_TOP : plan.lift + PIN_TOP - top}px`;
        row.style.setProperty('--stuck', String(plan.scrim));
        row.setAttribute('data-stuck', '');
      });
    };

    let frame = 0;
    const schedule = (): void => {
      if (frame === 0) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          apply();
        });
      }
    };

    apply();
    scroller.addEventListener('scroll', schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    if (scroller.firstElementChild !== null) observer.observe(scroller.firstElementChild);
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener('scroll', schedule);
      observer.disconnect();
    };
  }, [scrollerRef]);
}

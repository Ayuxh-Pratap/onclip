'use client';

import { formatShortcut } from '@ui-sdk/react/shortcuts';
import { useLayoutEffect, useRef } from 'react';
import { Icon } from '@/design-system/icons';
import { tokens } from '@/design-system/tokens';
import { prefersReducedMotion } from '@/lib/reduced-motion';
import { createSpring, MAX_FRAME_SECONDS, stepSpring } from '@/lib/spring';
import styles from './ToolPreview.module.css';
import { previewEntry, slideDirection, type PreviewId } from './tool-preview';

export const TOOL_PREVIEW_ID = 'tool-preview';

const SLIDE = tokens.layout.previewSlide;
const BLUR = tokens.layout.previewBlur;

interface ToolPreviewProps {
  id: PreviewId;
  previous: PreviewId | null;
  /** The hovered control's centre, in pixels from the toolbar's leading edge. */
  x: number;
}

/**
 * The card above the toolbar that says what the hovered control does. It opens at once, follows
 * the pointer between controls on the design system's spring, and its content slides in from
 * the side the pointer came from.
 */
export function ToolPreview({ id, previous, x }: ToolPreviewProps) {
  const card = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const position = useRef(createSpring(x));
  const slide = useRef(createSpring(0));
  const entry = previewEntry(id);

  useLayoutEffect(() => {
    const paint = (): void => {
      if (card.current !== null) card.current.style.left = `${position.current.value}px`;
      if (pane.current !== null) {
        const offset = slide.current.value;
        const away = Math.min(1, Math.abs(offset));
        pane.current.style.transform = `translateX(${offset * SLIDE}px)`;
        pane.current.style.opacity = String(1 - away);
        pane.current.style.filter = away > 0.001 ? `blur(${away * BLUR}px)` : 'none';
      }
    };

    position.current.target = x;
    slide.current.value = slideDirection(previous, id);
    slide.current.velocity = 0;
    slide.current.target = 0;
    if (previous === null || prefersReducedMotion()) {
      position.current.value = x;
      position.current.velocity = 0;
      slide.current.value = 0;
      paint();
      return undefined;
    }

    paint();
    let frame = 0;
    let last: number | undefined;
    const tick = (now: number): void => {
      const dt = Math.min(MAX_FRAME_SECONDS, (now - (last ?? now)) / 1000);
      last = now;
      // Pixels settle to a hundredth; the slide is a 0..1 value.
      const placed = stepSpring(position.current, dt, 0.01);
      const slid = stepSpring(slide.current, dt);
      if (placed) position.current.value = position.current.target;
      if (slid) slide.current.value = slide.current.target;
      paint();
      if (!placed || !slid) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [id, previous, x]);

  return (
    <div ref={card} id={TOOL_PREVIEW_ID} role="tooltip" className={styles.card}>
      <div ref={pane} className={styles.pane}>
        <div className={styles.text}>
          <span className={styles.title}>
            {entry.lines[0]}
            {entry.lines[1] === undefined ? null : (
              <>
                <br />
                {entry.lines[1]}
              </>
            )}
          </span>
          {entry.shortcut === undefined ? null : (
            <kbd className={styles.key}>{formatShortcut(entry.shortcut)}</kbd>
          )}
        </div>
        <div className={styles.art} aria-hidden="true">
          <div className={styles.sheet}>
            <Icon name={entry.icon} />
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { Toggle } from '@ui-sdk/react/toggle';
import type { CanvasFrame } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { frameTitleVisible } from './camera';
import styles from './Canvas.module.css';

/** A frame on the canvas: a card, its ring, and its title when the zoom allows. */
export function Frame({ frame }: { frame: CanvasFrame }) {
  const selected = useEditor((state) => state.selectedFrameId === frame.id);
  const titleVisible = useEditor((state) => frameTitleVisible(state.zoom));
  const selectable = useEditor((state) => state.tool === 'select');
  const selectFrame = useEditor((state) => state.selectFrame);

  return (
    <div
      className={styles.frame}
      data-frame={frame.id}
      data-selected={selected ? '' : undefined}
      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
    >
      {titleVisible ? (
        <div className={styles.title} aria-hidden="true">
          <span className={styles.titleText}>{frame.name}</span>
        </div>
      ) : null}
      <Toggle
        className={styles.card}
        aria-label={frame.name}
        pressed={selected}
        disabled={!selectable}
        // Pressing a selected frame keeps it selected; empty canvas clears the selection.
        onPressedChange={(pressed, details) => {
          if (pressed) selectFrame(frame.id);
          else details.cancel();
        }}
      />
      <div className={styles.ring} aria-hidden="true" />
    </div>
  );
}

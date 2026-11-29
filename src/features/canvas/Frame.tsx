'use client';

import { Toggle } from '@/components/ui/toggle';
import type { CanvasFrame } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { cn } from '@/lib/cn';
import { frameTitleVisible } from './camera';

/**
 * The ring keeps its thickness on screen at any zoom: `--ring-size` is the thickness wanted
 * and `--frame-zoom` (written by the canvas) is divided out of it.
 */
const RING = cn(
  'pointer-events-none absolute [--ring-size:var(--spacing-hairline)]',
  '[--ring-width:calc(var(--ring-size)/max(var(--frame-zoom),var(--layout-zoom-min)))]',
  'inset-[calc(-1*var(--ring-width))] border-(length:--ring-width) border-border',
);

/** Under the pointer, selected, or focused from the keyboard. */
const RING_ACTIVE = '[--ring-size:var(--spacing-ring)] border-primary';
const RING_HOVER =
  'group-hover/frame:[--ring-size:var(--spacing-ring)] group-hover/frame:border-primary';
const RING_FOCUS =
  'peer-focus-ring:[--ring-size:var(--spacing-ring)] peer-focus-ring:border-primary';

/** The title keeps its size on screen: laid out at screen width, then scaled back up. */
const TITLE = cn(
  'pointer-events-none absolute bottom-full left-0 flex h-6 items-center justify-center px-2',
  'w-[calc(100%*var(--frame-zoom))] mb-[calc(var(--spacing-1-5)/var(--frame-zoom))]',
  'origin-bottom-left [transform:scale(calc(1/var(--frame-zoom)))]',
);

/** A frame on the canvas: a card, its ring, and its title when the zoom allows. */
export function Frame({ frame }: { frame: CanvasFrame }) {
  const selected = useEditor((state) => state.selectedFrameId === frame.id);
  const titleVisible = useEditor((state) => frameTitleVisible(state.zoom));
  const selectable = useEditor((state) => state.tool === 'select');
  const panning = useEditor((state) => state.tool === 'pan');
  const selectFrame = useEditor((state) => state.selectFrame);

  return (
    <div
      className="group/frame absolute"
      data-frame={frame.id}
      data-selected={selected ? '' : undefined}
      style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
    >
      {titleVisible ? (
        <div className={TITLE} aria-hidden="true">
          <span className="truncate text-label text-text-secondary">{frame.name}</span>
        </div>
      ) : null}
      <Toggle
        // The ring shows focus, so the card draws no outline of its own.
        className={cn(
          'peer absolute inset-0 size-full bg-surface-card focus-ring:outline-none',
          panning ? 'cursor-[inherit]' : 'cursor-default',
        )}
        aria-label={frame.name}
        pressed={selected}
        disabled={!selectable}
        // Pressing a selected frame keeps it selected; empty canvas clears the selection.
        onPressedChange={(pressed, details) => {
          if (pressed) selectFrame(frame.id);
          else details.cancel();
        }}
      />
      <div
        className={cn(RING, selected ? RING_ACTIVE : RING_HOVER, RING_FOCUS)}
        aria-hidden="true"
      />
    </div>
  );
}

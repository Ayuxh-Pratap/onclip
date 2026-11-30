'use client';

import { useEffect, useRef, useState } from 'react';
import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@/components/ui/resizable';
import { tokens } from '@/design-system/tokens';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import { cn } from '@/lib/cn';
import { toShare } from '@/lib/share';
import { DockBar } from './DockBar';
import { TimelineSurface } from './TimelineSurface';

const px = (value: number): `${number}px` => `${value}px`;

/** The line along the top of the dock, shown while it is hovered, dragged or focused. */
const HANDLE = cn(
  'pointer-events-auto h-0',
  'before:inset-y-[calc(-0.5*var(--spacing-handle))] before:inset-x-0',
  'after:inset-y-[calc(-0.5*var(--spacing-rule))] after:inset-x-0 after:bg-transparent',
  'after:transition-[background-color]',
  'data-hovering:after:bg-text-tertiary data-dragging:after:bg-text-tertiary',
  'focus-ring:after:bg-text-tertiary',
);

/**
 * The timeline, docked along the bottom: between the left panel and the chat, under the left
 * panel too, or across the whole window after the rail. Its top edge drags between
 * 160 and 440px; UI SDK's Resizable owns the handle, and the height is kept in pixels as the
 * window changes, the way the side panels keep their widths.
 */
export function Dock() {
  const store = useEditorStoreApi();
  const hidden = useEditor((state) => state.mode !== 'edit' || state.chromeHidden);
  const height = useEditor((state) => state.dockHeight);
  // The width the person chose: between the panels, under the left panel too, or full.
  const start = useEditor((state) =>
    state.dockSpan === 'between' ? tokens.layout.rail + state.panels.sidebar : tokens.layout.rail,
  );
  const end = useEditor((state) => (state.dockSpan === 'full' ? 0 : state.panels.chat));
  const [controller] = useState(() => createResizableController());
  const group = useRef<HTMLDivElement>(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const element = group.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setTotal(element.getBoundingClientRect().height));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (total === 0 || hidden) return;
    const share = toShare(store.getState().dockHeight, total);
    const apply = (): void => {
      controller.setLayout([100 - share, share]);
    };
    apply();
    const frame = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(frame);
  }, [controller, store, total, hidden, height]);

  return (
    // Resizable sets its own style, so the dock's place is set on a box around it.
    <div
      className={cn('pointer-events-none absolute inset-y-0 z-(--layer-panel)', hidden && 'hidden')}
      style={{ insetInlineStart: start, insetInlineEnd: end }}
    >
      <Resizable
        ref={group}
        aria-label="Timeline height"
        orientation="vertical"
        controller={controller}
        className="pointer-events-none absolute inset-0 overflow-visible"
        onLayoutChange={(layout, details) => {
          if (details.reason !== 'drag' && details.reason !== 'step-key') return;
          const size = group.current?.getBoundingClientRect().height ?? 0;
          const share = layout[1];
          if (size === 0 || share === undefined) return;
          store.getState().setDockHeight((share / 100) * size);
        }}
      >
        <ResizablePanel id="dock-gap" className="pointer-events-none" />
        <ResizableHandle aria-label="Resize timeline" className={HANDLE} />
        <ResizablePanel
          id="dock"
          className="pointer-events-auto flex min-h-0 flex-col overflow-hidden"
          defaultSize={px(height)}
          minSize={px(tokens.layout.dockMin)}
          maxSize={px(tokens.layout.dockMax)}
          render={<section aria-label="Timeline dock" />}
        >
          <div className="flex min-h-0 flex-1 flex-col border-t-(length:--spacing-border) border-border bg-panel">
            <DockBar />
            <TimelineSurface />
          </div>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}

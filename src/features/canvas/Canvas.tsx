'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import { usePart, usePrimitive } from '@/components/ui/primitive';
import type { CanvasFrame } from '@/data';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import type { CanvasCommand } from '@/features/editor/store';
import { cn } from '@/lib/cn';
import { FIT_ZOOM, fitCamera, restingInsets, type Box } from './camera';
import { canvasPrimitive } from './canvas-primitive';
import { Frame } from './Frame';

interface CanvasProps {
  frames: CanvasFrame[];
}

/**
 * The infinite canvas. It fills the window behind the panels; the camera is placed once, over
 * the frames, inside the area the panels leave uncovered. After that it moves only when asked:
 * scroll to pan, Control or Command and scroll to zoom, drag empty space, or a View command.
 */
export function Canvas({ frames }: CanvasProps) {
  const store = useEditorStoreApi();
  const panAnywhere = useEditor((state) => state.tool === 'pan');
  const currentPageId = useEditor((state) => state.currentPageId);
  const selectFrame = useEditor((state) => state.selectFrame);
  const root = useRef<HTMLDivElement>(null);
  const shown = frames.filter((frame) => frame.pageId === currentPageId);

  const handle = usePrimitive(canvasPrimitive, {
    panAnywhere,
    onViewportChange: (viewport) => store.getState().setZoom(viewport.zoom),
  });

  const fit = useEffectEvent((boxes: readonly Box[]): void => {
    const element = root.current;
    if (element === null) return;
    const camera = fitCamera({
      boxes,
      viewport: { width: element.clientWidth, height: element.clientHeight },
      zoom: FIT_ZOOM,
      padding: restingInsets(store.getState().panels),
    });
    if (camera !== null) handle.api.place(camera);
  });

  const run = useEffectEvent((command: CanvasCommand): void => {
    const { viewport } = handle.api;
    if (command === 'focus') root.current?.focus({ preventScroll: true });
    else if (command === 'zoom-in') handle.api.zoomIn();
    else if (command === 'zoom-out') handle.api.zoomOut();
    else if (command === 'zoom-actual') viewport.zoomTo(1);
    else if (command === 'zoom-fit') fit(shown);
    else {
      const selected = shown.filter((frame) => frame.id === store.getState().selectedFrameId);
      fit(selected.length > 0 ? selected : shown);
    }
  });

  const placeOnOpen = useEffectEvent((): void => fit(shown));

  // Placed once, as the page opens. A resize or a panel drag does not move the camera.
  useLayoutEffect(() => {
    placeOnOpen();
  }, [currentPageId]);

  useEffect(() => store.getState().registerCanvas((command) => run(command)), [store]);

  return usePart(
    handle,
    'root',
    {},
    {
      ref: root,
      role: 'group',
      'aria-label': 'Canvas',
      'aria-description':
        'Scroll to pan. Hold Control or Command and scroll to zoom. Plus and minus zoom.',
      className: cn(
        // `--frame-zoom` is 1 until the canvas primitive writes the zoom of the camera.
        'group/canvas absolute inset-0 touch-none overflow-clip bg-ground outline-none [--frame-zoom:1]',
        panAnywhere && 'cursor-grab',
      ),
      onClick: (event) => {
        // A press on empty space clears the selection.
        const target = event.target;
        if (target === event.currentTarget || target === event.currentTarget.firstElementChild) {
          selectFrame(null);
        }
      },
      children: (
        <World>
          {shown.map((frame) => (
            <Frame key={frame.id} frame={frame} />
          ))}
        </World>
      ),
    },
    'div',
  );
}

function World({ children }: { children: React.ReactNode }) {
  return usePart(
    canvasPrimitive,
    'world',
    {},
    {
      // Nothing paints at the origin before the camera is placed.
      className:
        'absolute top-0 left-0 origin-top-left group-[:not([data-placed])]/canvas:invisible',
      children,
    },
    'div',
  );
}

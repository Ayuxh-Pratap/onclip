'use client';

import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react';
import type { CanvasFrame } from '@/data';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import type { CanvasCommand } from '@/features/editor/store';
import { cx } from '@/lib/cx';
import { FIT_ZOOM, fitCamera, restingInsets, type Box } from './camera';
import styles from './Canvas.module.css';
import { canvasPrimitive } from './canvas-primitive';
import { Frame } from './Frame';

/** How far one zoom step goes, as a factor. */
const ZOOM_STEP = 1.2;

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
    if (command === 'zoom-in') viewport.zoomBy(ZOOM_STEP);
    else if (command === 'zoom-out') viewport.zoomBy(1 / ZOOM_STEP);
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
      className: cx(styles.canvas, panAnywhere && styles.panning),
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
  return usePart(canvasPrimitive, 'world', {}, { className: styles.world, children }, 'div');
}

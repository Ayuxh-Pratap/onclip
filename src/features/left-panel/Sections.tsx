'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@/components/ui/resizable';
import { Toggle } from '@/components/ui/toggle';
import type { CanvasFrame, Page } from '@/data';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import { cn } from '@/lib/cn';
import { toShare } from '@/lib/share';
import { pagesContentHeight, pagesHeight, SECTION_FLOOR } from './page-split';
import {
  LIST,
  ROW,
  ROW_NAME,
  SECTION,
  SECTION_HEADER,
  SECTION_HEADER_WITH_ACTION,
  SECTION_TITLE,
} from './styles';

/**
 * The line between Pages and Designs: no height of its own, a wider hit area. A border, not a
 * background: at a half-pixel position a border snaps to the pixel grid.
 */
const SPLIT = cn(
  'h-0 after:inset-x-0 after:top-0',
  'after:border-t-(length:--spacing-border) after:border-border after:transition-[border-color]',
  'data-hovering:after:border-text-tertiary data-dragging:after:border-text-tertiary',
  'focus-ring:after:border-text-tertiary',
);

const px = (value: number): `${number}px` => `${value}px`;

interface SectionsProps {
  pages: Page[];
  frames: CanvasFrame[];
}

/**
 * Pages over Designs, with a line between them to drag. Until it is dragged, Pages takes what
 * its rows need (up to a share of the panel); after, it keeps the dragged height.
 */
export function Sections({ pages, frames }: SectionsProps) {
  const store = useEditorStoreApi();
  const currentPageId = useEditor((state) => state.currentPageId);
  const selectedFrameId = useEditor((state) => state.selectedFrameId);
  const selectFrame = useEditor((state) => state.selectFrame);
  const stored = useEditor((state) => state.pagesHeight);
  const [controller] = useState(() => createResizableController());
  const group = useRef<HTMLDivElement>(null);
  const [panelHeight, setPanelHeight] = useState(0);

  const content = pagesContentHeight(pages.length);
  // The newest design is drawn last on the canvas and listed first.
  const designs = frames.filter((frame) => frame.pageId === currentPageId).toReversed();

  useEffect(() => {
    const element = group.current;
    if (element === null) return;
    // The exact height: the panel is often a half pixel tall, and a rounded one would put the
    // split a fraction of a pixel off.
    const observer = new ResizeObserver(() =>
      setPanelHeight(element.getBoundingClientRect().height),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (panelHeight === 0) return;
    // As a share of the height just measured (see SidePanels for why not a pixel size).
    const share = toShare(pagesHeight(stored, panelHeight, content), panelHeight);
    const apply = (): void => {
      controller.setLayout([share, 100 - share]);
    };
    apply();
    // And again on the next frame, once Resizable has re-measured its limits (see SidePanels).
    const frame = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(frame);
  }, [controller, stored, panelHeight, content]);

  return (
    <Resizable
      ref={group}
      aria-label="Pages and designs"
      orientation="vertical"
      controller={controller}
      className="flex-1"
      onLayoutChange={(layout, details) => {
        if (details.reason !== 'drag' && details.reason !== 'step-key') return;
        const total = group.current?.getBoundingClientRect().height ?? 0;
        const share = layout[0];
        if (total === 0 || share === undefined) return;
        store.getState().setPagesHeight((share / 100) * total, total);
      }}
    >
      <ResizablePanel
        id="pages"
        className={SECTION}
        defaultSize={px(content)}
        minSize={px(SECTION_FLOOR)}
        render={<section aria-labelledby="pages-title" />}
      >
        <div className={SECTION_HEADER_WITH_ACTION}>
          <h2 id="pages-title" className={SECTION_TITLE}>
            Pages
          </h2>
          <IconButton label="New page" icon="add" size="md" iconSize="md" unavailable />
        </div>
        <ul className={LIST}>
          {pages.map((page) => (
            <li key={page.id}>
              <Button className={ROW} aria-current={page.id === currentPageId ? 'page' : undefined}>
                <span className={ROW_NAME}>{page.name}</span>
              </Button>
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize pages and designs" className={SPLIT} />
      <ResizablePanel
        id="designs"
        className={SECTION}
        minSize={px(SECTION_FLOOR)}
        render={<section aria-labelledby="designs-title" />}
      >
        <div className={SECTION_HEADER}>
          <h2 id="designs-title" className={SECTION_TITLE}>
            Designs
          </h2>
        </div>
        <ul className={cn(LIST, 'pb-13')}>
          {designs.map((frame) => (
            <li key={frame.id}>
              <Toggle
                className={ROW}
                title={frame.name}
                pressed={frame.id === selectedFrameId}
                onPressedChange={(pressed) => selectFrame(pressed ? frame.id : null)}
              >
                <Icon name="browser" size="sm" />
                <span className={ROW_NAME}>{frame.name}</span>
              </Toggle>
            </li>
          ))}
        </ul>
      </ResizablePanel>
    </Resizable>
  );
}

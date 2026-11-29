'use client';

import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@ui-sdk/react/resizable';
import { useEffect, useRef, useState } from 'react';
import type { CanvasFrame, Page } from '@/data';
import { Icon } from '@/design-system/icons';
import { IconButton } from '@/design-system/ui/IconButton';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import { toShare } from '@/lib/share';
import styles from './LeftPanel.module.css';
import { pagesContentHeight, pagesHeight, SECTION_FLOOR } from './page-split';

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
    const observer = new ResizeObserver(() => setPanelHeight(element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (panelHeight === 0) return;
    // As a share of the height just measured (see SidePanels for why not a pixel size).
    const share = toShare(pagesHeight(stored, panelHeight, content), panelHeight);
    controller.setLayout([share, 100 - share]);
  }, [controller, stored, panelHeight, content]);

  return (
    <Resizable
      ref={group}
      orientation="vertical"
      controller={controller}
      className={styles.sections}
      onLayoutChange={(layout, details) => {
        if (details.reason !== 'drag' && details.reason !== 'step-key') return;
        const total = group.current?.clientHeight ?? 0;
        const share = layout[0];
        if (total === 0 || share === undefined) return;
        store.getState().setPagesHeight((share / 100) * total, total);
      }}
    >
      <ResizablePanel
        id="pages"
        className={styles.section}
        defaultSize={px(content)}
        minSize={px(SECTION_FLOOR)}
        render={<section aria-labelledby="pages-title" />}
      >
        <div className={styles.sectionHeader} data-action="">
          <h2 id="pages-title" className={styles.sectionTitle}>
            Pages
          </h2>
          <IconButton label="New page" icon="add" size="md" iconSize="md" unavailable />
        </div>
        <ul className={styles.list}>
          {pages.map((page) => (
            <li key={page.id}>
              <button
                type="button"
                className={styles.row}
                aria-current={page.id === currentPageId ? 'page' : undefined}
              >
                <span className={styles.rowName}>{page.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize pages and designs" className={styles.split} />
      <ResizablePanel
        id="designs"
        className={styles.section}
        minSize={px(SECTION_FLOOR)}
        render={<section aria-labelledby="designs-title" />}
      >
        <div className={styles.sectionHeader}>
          <h2 id="designs-title" className={styles.sectionTitle}>
            Designs
          </h2>
        </div>
        <ul className={styles.list} data-long="">
          {designs.map((frame) => (
            <li key={frame.id}>
              <button
                type="button"
                className={styles.row}
                title={frame.name}
                aria-pressed={frame.id === selectedFrameId}
                onClick={() => selectFrame(frame.id === selectedFrameId ? null : frame.id)}
              >
                <Icon name="browser" size="sm" />
                <span className={styles.rowName}>{frame.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </ResizablePanel>
    </Resizable>
  );
}

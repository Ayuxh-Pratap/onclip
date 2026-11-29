'use client';

import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@ui-sdk/react/resizable';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tokens } from '@/design-system/tokens';
import { toShare } from '@/lib/share';
import { useEditor, useEditorStoreApi } from './EditorStoreProvider';
import { PANEL_LIMITS, panelMax } from './panels';
import styles from './SidePanels.module.css';
import { useSwitchClearance } from './useSwitchClearance';

const RAIL = tokens.layout.rail;
const px = (value: number): `${number}px` => `${value}px`;

interface SidePanelsProps {
  /** The rail and the left panel. */
  start: ReactNode;
  /** The chat panel. */
  end: ReactNode;
}

/**
 * The two side panels, laid over the canvas. UI SDK's Resizable owns the handles (pointer,
 * keyboard, ARIA); the widths it reports are stored in pixels, because a panel keeps its width
 * when the window changes size. The middle panel is empty and lets the pointer through to the
 * canvas beneath.
 */
export function SidePanels({ start, end }: SidePanelsProps) {
  const store = useEditorStoreApi();
  const hidden = useEditor((state) => state.mode === 'preview' || state.chromeHidden);
  const sidebar = useEditor((state) => state.panels.sidebar);
  const chat = useEditor((state) => state.panels.chat);
  const switchBox = useSwitchClearance();
  const [controller] = useState(() => createResizableController());
  const group = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = group.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.getBoundingClientRect().width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const sidebarMax = panelMax('sidebar', switchBox, width);
  const chatMax = panelMax('chat', switchBox, width);

  // Resizable keeps shares of the group, so a wider window would widen the panels. Put the
  // stored pixel widths back whenever the group's width or a maximum changes.
  useEffect(() => {
    if (width === 0 || hidden) return;
    const { panels, setPanelWidth } = store.getState();
    setPanelWidth('sidebar', panels.sidebar, sidebarMax);
    setPanelWidth('chat', panels.chat, chatMax);
    const next = store.getState().panels;
    // As shares of the width just measured: Resizable converts a pixel size with the width it
    // last saw, which during a window resize is the old one.
    const startShare = toShare(RAIL + next.sidebar, width);
    const endShare = toShare(next.chat, width);
    const apply = (): void => {
      controller.setLayout([startShare, 100 - startShare - endShare, endShare]);
    };
    apply();
    // And again on the next frame. When the group has just changed size, Resizable still holds
    // its panels' pixel limits as shares of the old size until the frame ends, and clamps the
    // first attempt to them.
    const frame = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(frame);
  }, [controller, store, width, hidden, sidebarMax, chatMax]);

  return (
    <Resizable
      ref={group}
      aria-label="Side panels"
      controller={controller}
      className={styles.group}
      data-hidden={hidden ? '' : undefined}
      onLayoutChange={(layout, details) => {
        if (details.reason !== 'drag' && details.reason !== 'step-key') return;
        const total = group.current?.getBoundingClientRect().width ?? 0;
        const [startShare, , endShare] = layout;
        if (total === 0 || startShare === undefined || endShare === undefined) return;
        const { setPanelWidth } = store.getState();
        setPanelWidth('sidebar', (startShare / 100) * total - RAIL, sidebarMax);
        setPanelWidth('chat', (endShare / 100) * total, chatMax);
      }}
    >
      <ResizablePanel
        id="side-start"
        className={styles.start}
        defaultSize={px(RAIL + sidebar)}
        minSize={px(RAIL + PANEL_LIMITS.sidebar.min)}
        maxSize={px(RAIL + sidebarMax)}
        render={<aside aria-label="Sidebar" />}
      >
        {start}
      </ResizablePanel>
      <ResizableHandle aria-label="Resize sidebar" className={styles.handle} />
      <ResizablePanel id="side-gap" className={styles.gap} />
      <ResizableHandle aria-label="Resize chat" className={styles.handle} />
      <ResizablePanel
        id="side-end"
        className={styles.end}
        defaultSize={px(chat)}
        minSize={px(PANEL_LIMITS.chat.min)}
        maxSize={px(chatMax)}
        render={<aside aria-label="Chat" />}
      >
        {end}
      </ResizablePanel>
    </Resizable>
  );
}

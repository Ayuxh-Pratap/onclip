'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  createResizableController,
  Resizable,
  ResizableHandle,
  ResizablePanel,
} from '@/components/ui/resizable';
import { tokens } from '@/design-system/tokens';
import { cn } from '@/lib/cn';
import { toShare } from '@/lib/share';
import { useEditor, useEditorStoreApi } from './EditorStoreProvider';
import { PANEL_LIMITS, panelMax } from './panels';
import { useSwitchClearance } from './useSwitchClearance';

const RAIL = tokens.layout.rail;
const px = (value: number): `${number}px` => `${value}px`;

/** A panel takes the pointer; the group it sits in lets it through to the canvas. */
const PANEL = 'pointer-events-auto flex min-w-0 overflow-hidden';

/** A line with no width of its own, shown while it is hovered, dragged or focused. */
const HANDLE = cn(
  'pointer-events-auto w-0',
  'before:inset-x-[calc(-0.5*var(--spacing-handle))] before:inset-y-0',
  'after:inset-x-[calc(-0.5*var(--spacing-rule))] after:inset-y-0 after:bg-transparent',
  'after:transition-[background-color]',
  'data-hovering:after:bg-text-tertiary data-dragging:after:bg-text-tertiary',
  'focus-ring:after:bg-text-tertiary',
);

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
  const hidden = useEditor((state) => state.mode !== 'edit' || state.chromeHidden);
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

  // A menu or chooser opened in a panel is drawn above everything, but it sits inside this group
  // in the page. Resizable decides a handle press by where the pointer is, on the document, so a
  // press on a popup over a panel's edge would start a resize and take the pointer from it. A
  // press from a popup stops here, before it reaches the document.
  useEffect(() => {
    const element = group.current;
    if (element === null) return;
    const keep = (event: PointerEvent): void => {
      if (event.target instanceof Element && event.target.closest('[popover]') !== null) {
        event.stopPropagation();
      }
    };
    element.addEventListener('pointerdown', keep);
    return () => element.removeEventListener('pointerdown', keep);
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
      // Laid over the canvas: only the panels and their handles take the pointer.
      className="pointer-events-none absolute inset-0 z-(--layer-panel) overflow-visible"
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
        className={cn(PANEL, hidden && 'hidden')}
        defaultSize={px(RAIL + sidebar)}
        minSize={px(RAIL + PANEL_LIMITS.sidebar.min)}
        maxSize={px(RAIL + sidebarMax)}
        render={<aside aria-label="Sidebar" />}
      >
        {start}
      </ResizablePanel>
      <ResizableHandle aria-label="Resize sidebar" className={cn(HANDLE, hidden && 'hidden')} />
      <ResizablePanel id="side-gap" className="pointer-events-none" />
      <ResizableHandle aria-label="Resize chat" className={cn(HANDLE, hidden && 'hidden')} />
      <ResizablePanel
        id="side-end"
        className={cn(PANEL, hidden && 'hidden')}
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

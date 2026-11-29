'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';
import { Toggle, ToggleGroup } from '@/components/ui/toggle';
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@/components/ui/toolbar';
import { tokens } from '@/design-system/tokens';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { Tool } from '@/features/editor/store';
import { cn } from '@/lib/cn';
import { useSpring } from '@/lib/useSpring';
import { foldStyle } from './fold';
import {
  closePreview,
  enterPreview,
  INITIAL_PREVIEW,
  PREVIEW_IDS,
  pressPreview,
  resetDismissal,
  type PreviewId,
} from './tool-preview';
import { TOOL_PREVIEW_ID, ToolPreview } from './ToolPreview';

const TOOLBAR_GAP = tokens.space['1'];
const PREVIEW_ATTRIBUTE = 'data-preview';

/**
 * A tool brightens under the pointer even when its feature is not built, because hovering it
 * still shows what it will do; and it keeps full strength for the same reason.
 */
const TOOL = 'min-w-0 hover:bg-fill-hover hover:text-text-primary data-disabled:opacity-100';

const WORKING_TOOLS: readonly { tool: Tool & PreviewId; label: string; icon: IconName }[] = [
  { tool: 'select', label: 'Select', icon: 'select' },
  { tool: 'pan', label: 'Pan', icon: 'pan' },
];

/** Tools whose feature (drawing on the canvas) is not built: present, named, and inert. */
const DRAWING_TOOLS: readonly { id: PreviewId; label: string; icon: IconName }[] = [
  { id: 'browser', label: 'New Browser', icon: 'browser' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'artifact', label: 'Artifact', icon: 'artifacts' },
];

function previewIdOf(target: EventTarget | null): PreviewId | null {
  if (!(target instanceof Element)) return null;
  const id = target.closest(`[${PREVIEW_ATTRIBUTE}]`)?.getAttribute(PREVIEW_ATTRIBUTE);
  return PREVIEW_IDS.find((known) => known === id) ?? null;
}

/**
 * The floating toolbar, centred in the part of the canvas the panels leave uncovered. In
 * Preview the drawing tools fold away on a spring, leaving the pointer tools and Start.
 * Hovering a control shows a card that says what it does.
 */
export function ToolbarDock() {
  const start = useEditor((state) =>
    state.mode === 'preview' || state.chromeHidden ? 0 : tokens.layout.rail + state.panels.sidebar,
  );
  const end = useEditor((state) =>
    state.mode === 'preview' || state.chromeHidden ? 0 : state.panels.chat,
  );
  const tool = useEditor((state) => state.tool);
  const setTool = useEditor((state) => state.setTool);
  const runCanvasCommand = useEditor((state) => state.runCanvasCommand);
  const folded = useEditor((state) => state.mode === 'preview');

  const bar = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState(INITIAL_PREVIEW);
  const [x, setX] = useState(0);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  const resetting = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(closing.current);
      clearTimeout(resetting.current);
    },
    [],
  );

  const enter = (target: EventTarget | null): void => {
    const id = previewIdOf(target);
    const control = target instanceof Element ? target.closest(`[${PREVIEW_ATTRIBUTE}]`) : null;
    if (id === null || control === null || bar.current === null) return;
    clearTimeout(closing.current);
    clearTimeout(resetting.current);
    const box = control.getBoundingClientRect();
    setX(box.left + box.width / 2 - bar.current.getBoundingClientRect().left);
    setPreview((state) => enterPreview(state, id));
  };

  const leave = (): void => {
    clearTimeout(closing.current);
    clearTimeout(resetting.current);
    closing.current = setTimeout(() => setPreview(closePreview), tokens.motion.previewClose.delay);
    resetting.current = setTimeout(
      () => setPreview(resetDismissal),
      tokens.motion.previewReset.delay,
    );
  };

  const describedBy = (id: PreviewId): string | undefined =>
    preview.current === id ? TOOL_PREVIEW_ID : undefined;

  return (
    <div
      className="pointer-events-none absolute bottom-toolbar-inset z-(--layer-float) flex justify-center"
      style={{ insetInlineStart: start, insetInlineEnd: end }}
    >
      <Toolbar
        ref={bar}
        aria-label="Canvas tools"
        className="pointer-events-auto"
        onPointerOver={(event) => enter(event.target)}
        onPointerLeave={leave}
        onFocus={(event) => enter(event.target)}
        onBlur={leave}
        onPointerDown={(event) => {
          const id = previewIdOf(event.target);
          if (id !== null) setPreview((state) => pressPreview(state, id));
        }}
      >
        <ToggleGroup
          aria-label="Pointer tools"
          // A group for assistive technology, and plain toolbar items for layout.
          className="contents"
          value={[tool]}
          // One tool is always chosen: pressing the current one keeps it.
          deselectable={false}
          onValueChange={(value) => {
            const next = WORKING_TOOLS.find((item) => item.tool === value[0]);
            if (next !== undefined) setTool(next.tool);
          }}
          onClick={(event) => {
            // A tool chosen with the pointer hands focus back to the canvas, so the next key
            // goes to the canvas and no focus ring is left on the tool. A keyboard press
            // (detail 0) keeps focus where the person is.
            if (event.detail > 0) runCanvasCommand('focus');
          }}
        >
          {WORKING_TOOLS.map(({ tool: value, label, icon }) => (
            <Toggle
              key={value}
              value={value}
              aria-label={label}
              aria-describedby={describedBy(value)}
              variant="ghost"
              size="lg"
              className={TOOL}
              {...{ [PREVIEW_ATTRIBUTE]: value }}
            >
              <Icon name={icon} />
            </Toggle>
          ))}
        </ToggleGroup>
        <Fold folded={folded} shownMargin={-tokens.size.border} divided>
          <ToolbarSeparator />
          {DRAWING_TOOLS.map(({ id, label, icon }) => (
            <ToolbarButton
              key={id}
              aria-label={label}
              aria-describedby={describedBy(id)}
              disabled
              size="lg"
              className={TOOL}
              {...{ [PREVIEW_ATTRIBUTE]: id }}
            >
              <Icon name={icon} />
            </ToolbarButton>
          ))}
        </Fold>
        <Fold folded={folded} shownMargin={0}>
          <ToolbarButton
            aria-label="Image"
            aria-describedby={describedBy('image')}
            disabled
            size="lg"
            className={TOOL}
            {...{ [PREVIEW_ATTRIBUTE]: 'image' }}
          >
            <Icon name="image" />
          </ToolbarButton>
        </Fold>
        <ToolbarButton
          aria-describedby={describedBy('run')}
          disabled
          variant="inverse"
          className="h-control-lg min-w-run cursor-default gap-2 rounded-sm py-2 ps-2-25 pe-3"
          {...{ [PREVIEW_ATTRIBUTE]: 'run' }}
        >
          <Icon name="run" />
          Start
        </ToolbarButton>
        {preview.current === null ? null : (
          <ToolPreview id={preview.current} previous={preview.previous} x={x} />
        )}
      </Toolbar>
    </div>
  );
}

interface FoldProps {
  folded: boolean;
  shownMargin: number;
  divided?: boolean;
  children: ReactNode;
}

function Fold({ folded, shownMargin, divided = false, children }: FoldProps) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useSpring(folded ? 0 : 1, (shown) => {
    const element = outer.current;
    if (element === null) return;
    const style = foldStyle(shown, {
      // Whole pixels: the divider is half a pixel wide, and a fractional width would leave the
      // toolbar on a half pixel.
      natural: Math.floor(inner.current?.getBoundingClientRect().width ?? 0),
      shownMargin,
      hiddenMargin: -TOOLBAR_GAP,
    });
    element.style.width = `${style.width}px`;
    element.style.opacity = String(style.opacity);
    element.style.marginInlineStart = `${style.marginInlineStart}px`;
  });

  return (
    <div
      ref={outer}
      className={cn(
        'flex flex-none items-center justify-end overflow-hidden',
        divided && '-ms-border',
      )}
      data-divided={divided ? '' : undefined}
      data-folded={folded ? '' : undefined}
      inert={folded}
    >
      <div ref={inner} className="flex flex-none items-center gap-1">
        {children}
      </div>
    </div>
  );
}

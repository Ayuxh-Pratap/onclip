'use client';

import { useShallow } from 'zustand/react/shallow';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Toggle } from '@/components/ui/toggle';
import type { AspectRatio, OverlayClip, TextClip } from '@/data';
import { tokens } from '@/design-system/tokens';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { selectCover } from '@/features/editor/store';
import { isClipSelected } from '@/features/timeline/store';
import {
  activeAt,
  clipName,
  isBlankClip,
  isMediaClip,
  isOverlayClip,
  isTextClip,
} from '@/features/timeline/timeline';
import {
  useTimeline,
  useTimelineActions,
  useTimelineStoreApi,
} from '@/features/timeline/TimelineProvider';
import { cn } from '@/lib/cn';
import {
  captionLayout,
  fitFrame,
  RESOLUTION,
  TITLE_LINE_HEIGHT,
  titleBoxPadding,
  titleEntrance,
  titleFontSize,
} from './frame';
import { PreviewTransport } from './PreviewTransport';

const RATIOS: readonly AspectRatio[] = ['16:9', '9:16', '1:1'];

/**
 * The player: the video frame in the part of the ground the panels and the timeline leave
 * uncovered, with the project's name, its format and its size above it. The footage is a
 * placeholder; titles and captions are drawn over it as they will play.
 */
export function Player({ projectName }: { projectName: string }) {
  const cover = useEditor(useShallow(selectCover));
  const preview = useEditor((state) => state.mode === 'preview');
  const empty = useTimeline((state) => state.timeline.clips.length === 0);
  const ratio = useTimeline((state) => state.timeline.ratio);
  const actions = useTimelineActions();
  const stage = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = stage.current;
    if (element === null) return;
    // The content box: the stage's padding is room the frame keeps clear of.
    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        setSpace({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const chrome = preview ? 0 : tokens.layout.frameChrome;
  const frame = fitFrame(space.width, Math.max(0, space.height - chrome), ratio);

  return (
    <section
      aria-label="Player"
      className="absolute top-mode-band flex flex-col"
      style={{ left: cover.start, right: cover.end, bottom: cover.bottom }}
    >
      <div
        ref={stage}
        className="relative flex min-h-0 flex-1 items-center justify-center px-stage-inset pt-0 pb-stage-inset"
      >
        {empty ? (
          <EmptyStage />
        ) : (
          <div className="flex flex-col" style={{ width: frame.width }}>
            {preview ? null : (
              <div className="flex h-frame-chrome w-max items-center gap-1-5 text-supporting whitespace-nowrap text-text-tertiary">
                <span className="truncate">{projectName}</span>
                <span aria-hidden="true">·</span>
                <Select
                  value={ratio}
                  onValueChange={(value, details) => {
                    if (value !== null) actions.setRatio(value as AspectRatio, details.event);
                  }}
                >
                  <SelectTrigger aria-label="Aspect ratio">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RATIOS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-text-muted tabular-nums">{RESOLUTION[ratio].label}</span>
              </div>
            )}
            <Frame width={frame.width} height={frame.height} />
          </div>
        )}
      </div>
      {preview && !empty ? <PreviewTransport /> : null}
    </section>
  );
}

function EmptyStage() {
  return (
    <div className="grid w-full max-w-preview justify-items-center gap-1-5 rounded-sm border-(length:--spacing-border) border-dashed border-border p-6 text-center text-supporting text-text-tertiary">
      <span className="text-body-strong text-text-primary">Add footage to start</span>
      <span>Drag files here, pick from Media, or ask the agent for a first cut.</span>
      <Button variant="inverse" unavailable className="mt-1-5 h-control-md rounded-sm px-3">
        Import media
      </Button>
    </div>
  );
}

function Frame({ width, height }: { width: number; height: number }) {
  const store = useTimelineStoreApi();
  const preview = useEditor((state) => state.mode === 'preview');
  const time = useTimeline((state) => state.time);
  const timeline = useTimeline((state) => state.timeline);
  const assets = useTimeline((state) => state.assets);
  const tracks = useTimeline((state) => state.timeline.tracks);
  const shot = tracks.video.hidden ? undefined : activeAt(timeline, 'video', time)[0];
  const over = tracks.text.hidden ? [] : activeAt(timeline, 'text', time);
  const titles = over.filter(isTextClip);
  const overlays = over.filter(isOverlayClip);
  const cue = tracks.caption.hidden
    ? undefined
    : timeline.cues.find((item) => time >= item.start && time < item.end);

  return (
    <div
      className="relative overflow-hidden bg-player-frame ring-(length:--spacing-hairline) ring-hairline"
      style={{ width, height }}
      data-frame=""
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (preview) store.getState().setPlaying(!store.getState().playing);
        else store.getState().select(null);
      }}
    >
      {shot === undefined ? null : isBlankClip(shot) ? (
        // A blank: its colour, and nothing on it.
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: shot.color }}
          aria-label="Shot: Blank"
          role="img"
        />
      ) : (
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-supporting text-text-muted"
          style={{ opacity: isMediaClip(shot) ? shot.opacity / 100 : 1 }}
          aria-label={`Shot: ${clipName(shot, assets)}`}
          role="img"
        >
          <Icon name="film" size="lg" />
          <span>{clipName(shot, assets)}</span>
        </div>
      )}
      {overlays.map((overlay) => (
        <Overlay key={overlay.id} overlay={overlay} />
      ))}
      {titles.map((title) => (
        <Title key={title.id} title={title} frameHeight={height} time={time} />
      ))}
      {cue === undefined ? null : <CaptionLine text={cue.text} frameHeight={height} />}
    </div>
  );
}

function CaptionLine({ text, frameHeight }: { text: string; frameHeight: number }) {
  const layout = captionLayout(frameHeight);
  return (
    <div
      className="pointer-events-none absolute inset-x-0 flex justify-center"
      style={{ bottom: layout.bottom, paddingInline: layout.inset }}
    >
      <span
        className="rounded-sm bg-player-title-box text-center text-text-primary"
        style={{
          fontSize: layout.fontSize,
          lineHeight: layout.lineHeight,
          paddingInline: layout.fontSize / 2,
        }}
      >
        {text}
      </span>
    </div>
  );
}

const CORNERS = [
  '-start-1 -top-1',
  '-end-1 -top-1',
  '-start-1 -bottom-1',
  '-end-1 -bottom-1',
] as const;

/** A title over the video. In Edit it is a control: pressed while selected, dragged to move. */
function Title({
  title,
  frameHeight,
  time,
}: {
  title: TextClip;
  frameHeight: number;
  time: number;
}) {
  const store = useTimelineStoreApi();
  const preview = useEditor((state) => state.mode === 'preview');
  const selected = useTimeline((state) => isClipSelected(state.selection, title.id));
  const { x, y, press } = useMoveInFrame(title);
  const size = titleFontSize(title, frameHeight);
  const entrance = titleEntrance(title, time);
  const boxed = title.style === 'lower' || title.style === 'quote';
  const padding = titleBoxPadding(size);

  const text = (
    <span
      className={cn('block whitespace-nowrap', boxed && 'rounded-sm bg-player-title-box')}
      style={{
        fontSize: size,
        fontWeight: title.weight,
        color: title.color,
        lineHeight: TITLE_LINE_HEIGHT,
        paddingInline: boxed ? padding.x : undefined,
        paddingBlock: boxed ? padding.y : undefined,
      }}
    >
      {title.text}
    </span>
  );

  const placement = {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    opacity: entrance.opacity,
    transform: `translate(-50%, calc(-50% + ${entrance.rise * size}px))`,
  };

  if (preview) {
    return (
      <div className="pointer-events-none absolute" style={placement}>
        {text}
      </div>
    );
  }

  return (
    <Toggle
      aria-label={`${title.text}, in the player`}
      pressed={selected}
      onPressedChange={(pressed, details) => {
        if (pressed) store.getState().selectClip(title.id);
        else details.cancel();
      }}
      className={cn(
        'absolute cursor-move touch-none p-0 select-none',
        'data-pressed:ring-(length:--spacing-ring) data-pressed:ring-primary',
      )}
      style={placement}
      onPointerDown={press}
    >
      {text}
      {selected
        ? CORNERS.map((corner) => (
            <span
              key={corner}
              aria-hidden="true"
              className={cn(
                'absolute size-1-5 rounded-xs bg-text-primary ring-(length:--spacing-border) ring-primary',
                corner,
              )}
            />
          ))
        : null}
    </Toggle>
  );
}

/**
 * Dragging a title or an overlay across the frame, in Edit. Gives where to draw it meanwhile, as
 * a share of the frame's width and height.
 */
function useMoveInFrame(clip: { id: string; x: number; y: number }) {
  const store = useTimelineStoreApi();
  const actions = useTimelineActions();
  const preview = useEditor((state) => state.mode === 'preview');
  const [moved, setMoved] = useState<{ x: number; y: number } | null>(null);

  const press = (event: ReactPointerEvent<HTMLElement>): void => {
    if (preview || event.button !== 0) return;
    store.getState().selectClip(clip.id);
    if (store.getState().timeline.tracks.text.locked) return;
    const element = event.currentTarget;
    const frame = element.parentElement?.getBoundingClientRect();
    if (frame === undefined) return;
    const origin = { x: event.clientX, y: event.clientY };
    let next: { x: number; y: number } | null = null;
    element.setPointerCapture(event.pointerId);
    const clamp = (value: number): number => Math.min(1, Math.max(0, value));
    const move = (pointer: PointerEvent): void => {
      next = {
        x: clamp(clip.x + (pointer.clientX - origin.x) / frame.width),
        y: clamp(clip.y + (pointer.clientY - origin.y) / frame.height),
      };
      setMoved(next);
    };
    const up = (pointer: PointerEvent): void => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      setMoved(null);
      if (next !== null) actions.moveTitle(clip.id, next.x, next.y, pointer);
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
  };

  return { x: moved?.x ?? clip.x, y: moved?.y ?? clip.y, press };
}

const OVERLAY_ICON = { photo: 'image', video: 'film', element: 'element' } as const;

/** Each overlay's shape, as a width over a height. */
const SHAPE = { photo: 16 / 9, video: 16 / 9, element: 1 } as const;

/**
 * A photo, a video or an element over the video: a placeholder the size and place of the real
 * thing (the footage is not drawn yet). In Edit it is chosen and dragged as a title is.
 */
function Overlay({ overlay }: { overlay: OverlayClip }) {
  const store = useTimelineStoreApi();
  const preview = useEditor((state) => state.mode === 'preview');
  const name = useTimeline((state) => clipName(overlay, state.assets));
  const selected = useTimeline((state) => isClipSelected(state.selection, overlay.id));
  const { x, y, press } = useMoveInFrame(overlay);
  const placement = {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${overlay.scale * 100}%`,
    opacity: overlay.opacity / 100,
    transform: 'translate(-50%, -50%)',
    // An element is square; a photo or a clip takes the frame's own shape.
    aspectRatio: SHAPE[overlay.overlay],
  };
  const look = cn(
    'absolute flex flex-col items-center justify-center gap-1 overflow-hidden p-1',
    'rounded-xs bg-surface-raised text-supporting text-text-tertiary',
  );
  const body = (
    <>
      <Icon name={OVERLAY_ICON[overlay.overlay]} size="md" />
      <span className="max-w-full truncate">{name}</span>
    </>
  );

  if (preview) {
    return (
      <div
        className={cn(look, 'pointer-events-none')}
        style={placement}
        role="img"
        aria-label={`Overlay: ${name}`}
      >
        {body}
      </div>
    );
  }
  return (
    <Toggle
      aria-label={`${name}, in the player`}
      pressed={selected}
      onPressedChange={(pressed, details) => {
        if (pressed) store.getState().selectClip(overlay.id);
        else details.cancel();
      }}
      className={cn(
        look,
        'h-auto cursor-move touch-none select-none',
        'data-pressed:ring-(length:--spacing-ring) data-pressed:ring-primary',
      )}
      style={placement}
      onPointerDown={press}
    >
      {body}
    </Toggle>
  );
}

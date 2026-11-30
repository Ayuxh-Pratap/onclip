'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { usePart, usePrimitive } from '@/components/ui/primitive';
import {
  ScrollArea,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@/components/ui/scroll-area';
import { tokens } from '@/design-system/tokens';
import type { TrackId } from '@/data';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import type { Tool } from '@/features/editor/store';
import { cn } from '@/lib/cn';
import { ClipView, CueView } from './ClipView';
import { ASSET_DRAG } from './drop';
import { clipsInBox } from './editing';
import { MarkerFlag } from './MarkerFlag';
import { TrackHeads } from './TrackHeads';
import {
  clipsOn,
  formatShort,
  rulerTicks,
  scrollAfterZoom,
  timelineLength,
  wheelZoom,
} from './timeline';
import { timelinePrimitive } from './timeline-primitive';
import {
  useTimeline,
  useTimelineActions,
  useTimelineStoreApi,
  useTimelineWiring,
} from './TimelineProvider';

/** The pointer over the lanes says what the tool does. */
const LANES_CURSOR: Record<Tool, string> = {
  select: '',
  blade: 'cursor-crosshair',
  hand: 'cursor-grab',
};

const EMPTY_HINT: Partial<Record<TrackId, string>> = {
  video: 'Drop video here',
  caption: 'No captions. Generate them from the voiceover.',
};

/**
 * Where the content runs past the view's left or right edge, it fades out over a short distance,
 * so clips slide away under the track icons rather than meeting them (as the VN editor does).
 */
const EDGE_FADE = cn(
  '[--scroll-area-overflow-x-start:inherit] [--scroll-area-overflow-x-end:inherit]',
  '[mask-image:linear-gradient(to_right,transparent,var(--color-black)_min(var(--scroll-area-overflow-x-start),var(--spacing-edge-fade)),var(--color-black)_calc(100%-min(var(--scroll-area-overflow-x-end),var(--spacing-edge-fade))),transparent)]',
);

/**
 * A press inside a menu or a popover drawn from the timeline (a marker's menu) bubbles through
 * it, but is not a press on the timeline: it must not scrub or pan, which would take the pointer
 * from the menu.
 */
const fromPopup = (target: EventTarget): boolean =>
  target instanceof Element && target.closest('[popover]') !== null;

/** How near the edge of the view a drag starts to scroll it, and how fast. */
const EDGE = tokens.layout.followMargin / 2;

/**
 * The timeline itself: track names on the left; the ruler, the lanes and the playhead scrolling
 * on the right. Its root is the timeline primitive, so the agent bridge sees one "Timeline" with
 * the whole edit as its value and its edits as actions.
 */
export function TimelineSurface() {
  const { apiRef, rootRef, viewportRef, commands, accept } = useTimelineWiring();
  const editor = useEditorStoreApi();
  const timeline = useTimeline((state) => state.timeline);
  const handle = usePrimitive(timelinePrimitive, {
    value: timeline,
    onValueChange: (next) => accept(next),
    commands,
  });

  useEffect(() => {
    apiRef.current = handle.api;
    return () => {
      if (apiRef.current === handle.api) apiRef.current = null;
    };
  }, [apiRef, handle.api]);

  useEffect(
    () =>
      editor.getState().registerWorkspace(() => rootRef.current?.focus({ preventScroll: true })),
    [editor, rootRef],
  );

  return usePart(
    handle,
    'root',
    {},
    {
      ref: rootRef as React.RefObject<HTMLDivElement | null>,
      'aria-label': 'Timeline',
      tabIndex: -1,
      className: cn(
        // Dragging on the timeline never selects its text.
        'grid min-h-0 flex-1 grid-cols-[var(--spacing-track-header-compact)_1fr] outline-none select-none',
      ),
      children: (
        <>
          <TrackHeads />
          <Lanes viewportRef={viewportRef} />
        </>
      ),
    },
    'div',
  );
}

function Lanes({ viewportRef }: { viewportRef: React.RefObject<HTMLElement | null> }) {
  const store = useTimelineStoreApi();
  const actions = useTimelineActions();
  const tool = useEditor((state) => state.tool);
  const timeline = useTimeline((state) => state.timeline);
  const tracks = useTimeline((state) => state.trackList);
  const settings = useTimeline((state) => state.timeline.tracks);
  const zoom = useTimeline((state) => state.zoom);
  const time = useTimeline((state) => state.time);
  const playing = useTimeline((state) => state.playing);
  const snapLine = useTimeline((state) => state.snapLine);
  const lanes = useRef<HTMLDivElement>(null);
  /** A box being drawn with Shift held, in the lanes' own pixels. */
  const [box, setBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  /** The view's width, so the ruler reaches across all of it however short the video. */
  const [viewWidth, setViewWidth] = useState(0);
  /** Where to scroll once a wheel zoom has been drawn. */
  const pendingScroll = useRef<number | null>(null);
  const length = timelineLength(timeline);
  const width = Math.max(length * zoom + tokens.layout.timelineTail, viewWidth);
  /** The ruler runs to the end of whatever is wider: the video or the view. */
  const rulerLength = Math.max(length, viewWidth / zoom);

  useEffect(() => {
    const element = viewportRef.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setViewWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, [viewportRef]);

  // The view follows the playhead while it plays.
  useEffect(() => {
    const element = viewportRef.current;
    if (!playing || element === null) return;
    const x = time * zoom;
    const margin = tokens.layout.followMargin;
    if (x > element.scrollLeft + element.clientWidth - margin) element.scrollLeft = x - margin;
  }, [playing, time, zoom, viewportRef]);

  // The wheel moves through time, and with Shift (or Control, or Command) zooms around the
  // pointer, as editors do. The listener is not passive, so the page does not scroll as well.
  useEffect(() => {
    const element = viewportRef.current;
    if (element === null) return;
    const wheel = (event: WheelEvent): void => {
      if (!event.shiftKey && !event.ctrlKey && !event.metaKey) {
        // A sideways swipe (a trackpad) scrolls as it is; an up-and-down turn moves through time.
        if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
        event.preventDefault();
        element.scrollLeft += event.deltaY;
        return;
      }
      event.preventDefault();
      // With Shift held, some browsers report the turn on the other axis.
      const delta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
      const from = store.getState().zoom;
      store.getState().setZoom(wheelZoom(from, delta));
      const to = store.getState().zoom;
      if (to === from) return;
      pendingScroll.current = scrollAfterZoom({
        scrollLeft: element.scrollLeft,
        pointer: event.clientX - element.getBoundingClientRect().left,
        from,
        to,
      });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [store, viewportRef]);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (element === null || pendingScroll.current === null) return;
    element.scrollLeft = pendingScroll.current;
    pendingScroll.current = null;
  }, [zoom, viewportRef]);

  const timeAt = (clientX: number): number => {
    const box = lanes.current?.getBoundingClientRect();
    return box === undefined ? 0 : (clientX - box.left) / store.getState().zoom;
  };

  /** The lane under a pointer's y, by the tracks' order. */
  const laneIndex = (clientY: number): number => {
    const top = lanes.current?.getBoundingClientRect().top ?? 0;
    return Math.floor((clientY - top) / tokens.layout.lane);
  };
  const laneAt = (clientY: number): TrackId | null =>
    store.getState().trackList[laneIndex(clientY)]?.id ?? null;

  /** Shift and a drag on an empty part of the lanes draws a box; the clips it touches are chosen. */
  const drawBox = (event: ReactPointerEvent<HTMLElement>): void => {
    const area = lanes.current;
    if (area === null) return;
    event.preventDefault();
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    const origin = area.getBoundingClientRect();
    const x0 = event.clientX - origin.left;
    const y0 = event.clientY - origin.top;
    const startTime = timeAt(event.clientX);
    const startLane = laneIndex(event.clientY);
    const already = store.getState().selection;
    const kept = already?.kind === 'clip' ? already.ids : [];
    const move = (next: PointerEvent): void => {
      edgeScroll(next.clientX);
      const now = area.getBoundingClientRect();
      setBox({ x0, y0, x1: next.clientX - now.left, y1: next.clientY - now.top });
      const state = store.getState();
      const found = clipsInBox(
        state.timeline,
        state.trackList.map((track) => track.id),
        {
          from: startTime,
          to: timeAt(next.clientX),
          top: startLane,
          bottom: laneIndex(next.clientY),
        },
      );
      state.selectClips([...kept, ...found.filter((id) => !kept.includes(id))]);
    };
    const up = (): void => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('lostpointercapture', up);
      setBox(null);
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('lostpointercapture', up);
  };

  /** Scrolls the view while a drag holds the pointer near either edge. */
  const edgeScroll = (clientX: number): void => {
    const element = viewportRef.current;
    if (element === null) return;
    const box = element.getBoundingClientRect();
    if (clientX > box.right - EDGE) element.scrollLeft += clientX - (box.right - EDGE);
    else if (clientX < box.left + EDGE) element.scrollLeft -= box.left + EDGE - clientX;
  };

  /** Moves the playhead with the pointer until it lets go. */
  const scrub = (event: ReactPointerEvent<HTMLElement>): void => {
    event.preventDefault();
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    actions.seek(timeAt(event.clientX));
    const move = (next: PointerEvent): void => {
      edgeScroll(next.clientX);
      actions.seek(timeAt(next.clientX));
    };
    const up = (): void => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('lostpointercapture', up);
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('lostpointercapture', up);
  };

  /** The pan hand moves the tracks up and down; the wheel moves through time. */
  const pan = (event: ReactPointerEvent<HTMLElement>): void => {
    const element = viewportRef.current;
    if (element === null) return;
    event.preventDefault();
    const startY = event.clientY;
    const startTop = element.scrollTop;
    const move = (next: PointerEvent): void => {
      element.scrollTop = startTop - (next.clientY - startY);
    };
    const up = (): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <ScrollArea className="min-h-0 min-w-0" aria-label="Timeline lanes">
      <ScrollAreaViewport
        ref={viewportRef as React.RefObject<HTMLDivElement | null>}
        className={cn('overflow-auto', EDGE_FADE, LANES_CURSOR[tool])}
        onScroll={(event) => {
          const heads = event.currentTarget
            .closest('[data-slot="timeline"]')
            ?.querySelector('[data-track-heads]');
          if (heads instanceof HTMLElement) heads.scrollTop = event.currentTarget.scrollTop;
        }}
        onPointerDown={(event) => {
          if (fromPopup(event.target)) return;
          if (event.button === 1 || (tool === 'hand' && event.button === 0)) pan(event);
        }}
      >
        <div className="relative" style={{ width }}>
          <div
            className="sticky top-0 z-(--layer-band) h-ruler cursor-pointer border-b-(length:--spacing-border) border-hairline bg-panel"
            data-ruler=""
            onPointerDown={(event) => {
              if (fromPopup(event.target)) return;
              if (tool !== 'hand' && event.button === 0) scrub(event);
            }}
          >
            {rulerTicks(rulerLength, zoom).map((tick) => (
              <span
                key={tick.time}
                aria-hidden="true"
                className={cn(
                  'absolute bottom-0 w-border',
                  tick.major ? 'h-1-5 bg-hairline' : 'h-0-75 bg-fill-hover',
                )}
                style={{ left: tick.time * zoom }}
              >
                {tick.major ? (
                  <span className="absolute bottom-0-75 left-1 text-caption text-text-muted tabular-nums">
                    {formatShort(tick.time)}
                  </span>
                ) : null}
              </span>
            ))}
            {timeline.markers.map((marker) => (
              <MarkerFlag key={marker.id} id={marker.id} timeAt={timeAt} />
            ))}
          </div>
          <div ref={lanes} className="relative">
            {tracks.map((track) => {
              const clips =
                track.id === 'caption' ? [] : clipsOn(timeline, track.id).map((clip) => clip.id);
              const empty =
                track.id === 'caption' ? timeline.cues.length === 0 : clips.length === 0;
              const hint = EMPTY_HINT[track.id];
              return (
                <div
                  key={track.id}
                  className={cn(
                    'relative h-lane',
                    settings[track.id].locked && 'opacity-(--opacity-disabled)',
                  )}
                  data-lane={track.id}
                  // A file dragged from the media drops where it is let go.
                  onDragOver={(event) => {
                    if (!event.dataTransfer.types.includes(ASSET_DRAG)) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'copy';
                  }}
                  onDrop={(event) => {
                    const id = event.dataTransfer.getData(ASSET_DRAG);
                    const asset = store.getState().assets.find((item) => item.id === id);
                    if (asset === undefined || track.id === 'caption') return;
                    event.preventDefault();
                    actions.addMedia(
                      asset,
                      track.id === 'text' ? 'overlay' : 'track',
                      event.nativeEvent,
                      timeAt(event.clientX),
                    );
                  }}
                  onPointerDown={(event) => {
                    if (event.target !== event.currentTarget || tool === 'hand') return;
                    if (event.button !== 0) return;
                    if (event.shiftKey) {
                      drawBox(event);
                      return;
                    }
                    actions.clearSelection();
                    // A press on an empty part of a lane moves the playhead, and a drag scrubs.
                    scrub(event);
                  }}
                >
                  {track.id === 'caption'
                    ? timeline.cues.map((cue) => <CueView key={cue.id} id={cue.id} />)
                    : clips.map((id) => (
                        <ClipView
                          key={id}
                          id={id}
                          timeAt={timeAt}
                          edgeScroll={edgeScroll}
                          laneAt={laneAt}
                        />
                      ))}
                  {empty && hint !== undefined ? (
                    <div className="pointer-events-none absolute inset-y-0-75 start-1 end-3 flex items-center rounded-sm border-(length:--spacing-hairline) border-dashed border-hairline ps-2 text-row text-text-muted">
                      {hint}
                    </div>
                  ) : null}
                </div>
              );
            })}
            {box === null ? null : (
              <div
                aria-hidden="true"
                data-select-box=""
                className="pointer-events-none absolute z-(--layer-panel) rounded-xs border-(length:--spacing-border) border-primary bg-primary-tint"
                style={{
                  left: Math.min(box.x0, box.x1),
                  top: Math.min(box.y0, box.y1),
                  width: Math.abs(box.x1 - box.x0),
                  height: Math.abs(box.y1 - box.y0),
                }}
              />
            )}
          </div>
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-(--layer-panel) w-border bg-text-primary"
            style={{ transform: `translateX(${time * zoom}px)` }}
            data-playhead=""
          >
            {/* The head is a handle: drag it to scrub. */}
            <span
              aria-hidden="true"
              data-playhead-head=""
              className={cn(
                'pointer-events-auto absolute top-0-75 h-playhead-head-height w-playhead-head-width',
                'left-[calc(-0.5*var(--spacing-playhead-head-width)+0.5*var(--spacing-border))]',
                'cursor-ew-resize rounded-b-sm bg-text-primary touch-none',
              )}
              onPointerDown={(event) => {
                if (event.button === 0) scrub(event);
              }}
            />
          </div>
          {snapLine === null ? null : (
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-(--layer-panel) w-border bg-primary"
              style={{ transform: `translateX(${snapLine * zoom}px)` }}
              aria-hidden="true"
            />
          )}
        </div>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollbar orientation="horizontal">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
      <ScrollAreaCorner />
    </ScrollArea>
  );
}

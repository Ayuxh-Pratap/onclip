'use client';

import { useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';
import { Toggle } from '@/components/ui/toggle';
import { tokens } from '@/design-system/tokens';
import type { TrackId } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { Tool } from '@/features/editor/store';
import { cn } from '@/lib/cn';
import { canMoveTo, moveClips } from './editing';
import { isClipSelected, selectedClipIds } from './store';
import {
  CLIP_KIND_ICON,
  clipEnd,
  clipKind,
  clipName,
  dragClip,
  formatShort,
  snapPoints,
  type DragMode,
} from './timeline';
import { useTimeline, useTimelineActions, useTimelineStoreApi } from './TimelineProvider';

/** Tinted: each kind's colour at 20%, edged at 55%. Video sits on the sketch grey. */
const KIND: Record<TrackId, string> = {
  text: 'bg-kind-text-fill ring-kind-text-edge',
  video: 'bg-surface-sketch ring-border',
  voice: 'bg-kind-voice-fill ring-kind-voice-edge',
  music: 'bg-kind-music-fill ring-kind-music-edge',
  caption: 'bg-kind-caption-fill ring-kind-caption-edge',
};

/** The tracks whose clips show an icon: what each clip is, on Overlays; the sound tracks'. */
const SHOWS_ICON: Partial<Record<TrackId, true>> = { text: true, voice: true, music: true };

const CLIP = cn(
  'absolute inset-y-0-75 flex min-w-0 items-center justify-start gap-1-5 overflow-hidden px-2',
  'rounded-sm ring-(length:--spacing-hairline) ring-inset',
  'text-row text-text-primary select-none touch-none',
  'cursor-grab focus-ring:outline-offset-0',
  // The edges are where a drag trims: a bar shows on each edge of the selected clip.
  "before:absolute before:inset-y-0 before:start-0 before:w-bar before:content-['']",
  "after:absolute after:inset-y-0 after:end-0 after:w-bar after:content-['']",
  'data-pressed:ring-(length:--spacing-border) data-pressed:ring-text-primary',
  'data-pressed:before:bg-text-primary data-pressed:after:bg-text-primary',
);

const SMALLEST = tokens.size.trimZone;

/** The pointer says what a press on a clip will do. */
const TOOL_CURSOR: Record<Tool, string> = {
  select: '',
  blade: 'cursor-crosshair',
  hand: 'cursor-[inherit]',
};

/** A video clip's name sits on a dark tab, to read over the footage. */
const LABEL: Partial<Record<TrackId, string>> = { video: 'rounded-xs bg-scrim px-1' };

interface ClipViewProps {
  id: string;
  /** The timeline time under a pointer's x. */
  timeAt: (clientX: number) => number;
  /** Scrolls the view while a drag nears its edge. */
  edgeScroll: (clientX: number) => void;
  /** The track whose lane is under a pointer's y, if any. */
  laneAt: (clientY: number) => TrackId | null;
}

/** A Shift press adds to the chosen clips, or takes away. */
const withShift = (event: Event | undefined): boolean =>
  (event instanceof MouseEvent || event instanceof KeyboardEvent) && event.shiftKey;

/**
 * A clip on its lane: UI SDK's Toggle, pressed while selected, so it can be reached and chosen
 * from the keyboard. With the select tool, its body drags to move it and its edges drag to trim
 * it, snapping to the other edges; with the blade, a press cuts it there.
 */
export function ClipView({ id, timeAt, edgeScroll, laneAt }: ClipViewProps) {
  const store = useTimelineStoreApi();
  const actions = useTimelineActions();
  const tool = useEditor((state) => state.tool);
  const clip = useTimeline((state) => state.timeline.clips.find((item) => item.id === id));
  const name = useTimeline((state) => (clip === undefined ? '' : clipName(clip, state.assets)));
  const selected = useTimeline((state) => isClipSelected(state.selection, id));
  const zoom = useTimeline((state) => state.zoom);
  const muted = useTimeline((state) =>
    clip === undefined ? false : state.timeline.tracks[clip.track].muted,
  );
  /** How far a drag of several chosen clips has moved this one. */
  const groupDelta = useTimeline((state) =>
    state.groupDrag !== null && state.groupDrag.ids.includes(id) ? state.groupDrag.delta : 0,
  );
  const order = useTimeline((state) => state.trackList);
  const [preview, setPreview] = useState<{ start: number; duration: number } | null>(null);
  /** The track a drag would move the clip to. */
  const [toTrack, setToTrack] = useState<TrackId | null>(null);
  if (clip === undefined) return null;

  const start = (preview?.start ?? clip.start) + groupDelta;
  const lanesDown =
    toTrack === null
      ? 0
      : order.findIndex((track) => track.id === toTrack) -
        order.findIndex((track) => track.id === clip.track);
  const duration = preview?.duration ?? clip.duration;
  const kind = clipKind(clip);
  const icon: IconName | undefined = SHOWS_ICON[clip.track] ? CLIP_KIND_ICON[kind] : undefined;

  const press = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0 || tool === 'hand') return;
    const state = store.getState();
    if (tool === 'blade') {
      event.preventDefault();
      actions.splitAt(id, timeAt(event.clientX), event.nativeEvent);
      return;
    }
    // Shift adds or takes away on the click; it never drags.
    if (event.shiftKey) return;
    // Pressing one of several chosen clips keeps them all, to drag together.
    if (!isClipSelected(state.selection, id)) state.selectClip(id);
    if (state.timeline.tracks[clip.track].locked) return;

    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    const offset = event.clientX - box.left;
    const mode: DragMode =
      offset < SMALLEST ? 'start' : offset > box.width - SMALLEST ? 'end' : 'move';
    const originX = event.clientX;
    const originY = event.clientY;
    // Measured in timeline time, so a view that scrolls under the drag is counted.
    const originTime = timeAt(event.clientX);
    const points = snapPoints(state.timeline, id, state.time);
    const chosen = selectedClipIds(store.getState().selection);
    const group = mode === 'move' && chosen.length > 1;
    let moved = false;
    let result: ReturnType<typeof dragClip> | null = null;
    let groupMoved = 0;
    let target: TrackId | null = null;
    element.setPointerCapture(event.pointerId);

    const move = (next: PointerEvent): void => {
      if (Math.abs(next.clientX - originX) > 2 || Math.abs(next.clientY - originY) > 2) {
        moved = true;
      }
      if (!moved) return;
      edgeScroll(next.clientX);
      const now = store.getState();
      if (group) {
        groupMoved = moveClips(now.timeline, chosen, timeAt(next.clientX) - originTime).delta;
        now.setGroupDrag({ ids: chosen, delta: groupMoved });
        return;
      }
      if (mode === 'move') {
        const lane = laneAt(next.clientY);
        target = lane !== null && canMoveTo(clip, lane) ? lane : null;
        setToTrack(target);
      }
      result = dragClip({
        timeline: now.timeline,
        assets: now.assets,
        id,
        mode,
        delta: timeAt(next.clientX) - originTime,
        points,
        snapDistance: now.snap ? tokens.layout.snapDistance / now.zoom : 0,
      });
      setPreview({ start: result.start, duration: result.duration });
      now.setSnapLine(result.snappedTo);
    };
    const up = (last: PointerEvent): void => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      store.getState().setSnapLine(null);
      store.getState().setGroupDrag(null);
      setPreview(null);
      setToTrack(null);
      if (!moved) {
        // A click without a drag chooses just this clip.
        store.getState().selectClip(id);
        actions.seek(timeAt(last.clientX));
        return;
      }
      if (group) {
        actions.placeMany(chosen, groupMoved, last);
        return;
      }
      if (result === null) return;
      if (target !== null) actions.moveToTrack(id, target, result.start, last);
      else actions.place(id, result, mode, last);
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
  };

  return (
    <Toggle
      aria-label={`${name}, ${formatShort(clip.start)} to ${formatShort(clipEnd(clip))}`}
      pressed={selected}
      // Pressing the selected clip keeps it selected; a press elsewhere on the lane clears it.
      onPressedChange={(pressed, details) => {
        if (withShift(details.event)) {
          store.getState().toggleClip(id);
          return;
        }
        if (pressed) store.getState().selectClip(id);
        else details.cancel();
      }}
      className={cn(
        CLIP,
        toTrack !== null && 'z-(--layer-panel) opacity-(--opacity-drag)',
        KIND[clip.track],
        muted && 'opacity-(--opacity-disabled)',
        TOOL_CURSOR[tool],
      )}
      style={{
        left: start * zoom,
        width: Math.max(SMALLEST, duration * zoom),
        transform:
          lanesDown === 0 ? undefined : `translateY(calc(${lanesDown} * var(--spacing-lane)))`,
      }}
      data-clip={id}
      data-kind={kind}
      onPointerDown={press}
    >
      {icon === undefined ? null : <Icon name={icon} size="xs" className="flex-none" />}
      <span className={cn('min-w-0 truncate', LABEL[clip.track])}>{name}</span>
    </Toggle>
  );
}

/** A line of captions on the Captions lane. Pressing it selects it. */
export function CueView({ id }: { id: string }) {
  const store = useTimelineStoreApi();
  const cue = useTimeline((state) => state.timeline.cues.find((item) => item.id === id));
  const zoom = useTimeline((state) => state.zoom);
  const selected = useTimeline(
    (state) => state.selection?.kind === 'cue' && state.selection.id === id,
  );
  if (cue === undefined) return null;
  return (
    <Toggle
      aria-label={`${cue.text}, ${formatShort(cue.start)}`}
      pressed={selected}
      onPressedChange={(pressed, details) => {
        if (pressed) store.getState().select({ kind: 'cue', id });
        else details.cancel();
      }}
      className={cn(CLIP, KIND.caption, 'cursor-pointer')}
      style={{ left: cue.start * zoom, width: Math.max(SMALLEST, (cue.end - cue.start) * zoom) }}
      data-cue={id}
    >
      <Icon name="captions" size="xs" className="flex-none" />
      <span className="min-w-0 truncate">{cue.text}</span>
    </Toggle>
  );
}

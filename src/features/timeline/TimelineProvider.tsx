'use client';

import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import type { StoreApi } from 'zustand';
import { useStore } from 'zustand';
import { createHistory } from '@/components/ui/history';
import type {
  AspectRatio,
  CaptionStyle,
  Clip,
  MediaAsset,
  TextClip,
  TextStyle,
  Timeline,
  TrackId,
  VideoProject,
} from '@/data';
import { useDataSource } from '@/data/DataSourceProvider';
import { useAgentBridge } from '@/features/agent/AgentBridgeProvider';
import {
  addMedia,
  clipsUsing,
  copyClips,
  editCue,
  moveClips,
  moveToTrack,
  pasteClips,
  removeClipsUsing,
  rippleDelete,
  setClipField,
} from './editing';
import {
  addMarker,
  moveMarker,
  nextMarker,
  previousMarker,
  removeMarker,
  renameMarker,
} from './markers';
import { nextRate } from './playback';
import {
  createTimelineStore,
  selectedClipIds,
  selectedMarkerId,
  type TimelineStore,
} from './store';
import type { TimelineApi, TimelineCommands, TrackSwitch } from './timeline-primitive';
import {
  addBlank,
  addTitle,
  clipEnd,
  clipName,
  dragClip,
  duplicateClip,
  formatTimecode,
  isMediaClip,
  isOverlayClip,
  isTextClip,
  removeClip,
  setTextStyle,
  splitClip,
  stepZoom,
  TEXT_STYLE_NAMES,
  timelineLength,
  type DragResult,
} from './timeline';

type History = ReturnType<typeof createHistory>;

interface TimelineContextValue {
  store: StoreApi<TimelineStore>;
  /** The mounted timeline's API; null until it mounts. */
  apiRef: RefObject<TimelineApi | null>;
  /** The timeline's element, which the history listens inside. */
  rootRef: RefObject<HTMLElement | null>;
  /** The scrolling lanes, whose width "fit" fills. */
  viewportRef: RefObject<HTMLElement | null>;
  commands: TimelineCommands;
  /** Called with every new timeline the timeline component reports. */
  accept: (next: Timeline) => void;
  history: History | null;
  describe: (timeline: Timeline) => string | undefined;
  /** Records what an edit did, for the undo button's label. Returns the same timeline. */
  name: (timeline: Timeline, description: string) => Timeline;
  /** Clips to choose once the edit that makes them has landed. */
  chooseAfter: (ids: string[]) => void;
}

const TimelineContext = createContext<TimelineContextValue | null>(null);

function useTimelineContext(): TimelineContextValue {
  const value = use(TimelineContext);
  if (value === null) throw new Error('The timeline needs a TimelineProvider above it.');
  return value;
}

const SWITCH_WORD: Record<TrackSwitch, [string, string]> = {
  muted: ['Muted', 'Unmuted'],
  hidden: ['Hid', 'Showed'],
  locked: ['Locked', 'Unlocked'],
};

/**
 * One timeline per mounted editor: its store, the commands the timeline primitive and the
 * controls share, and the history that undoes edits. Edits are saved through the data source.
 */
export function TimelineProvider({
  video,
  children,
}: {
  video: VideoProject;
  children: ReactNode;
}) {
  const source = useDataSource();
  const agent = useAgentBridge();
  const [store] = useState(() => createTimelineStore(video));
  const apiRef = useRef<TimelineApi | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);
  const [descriptions] = useState(() => new WeakMap<Timeline, string>());
  const pendingSelection = useRef<string[] | null>(null);
  const [history, setHistory] = useState<History | null>(null);

  useEffect(() => {
    if (agent === null) return;
    const recorded = createHistory(agent, {
      within: () => rootRef.current,
      keys: ['value'],
      // Every edit is its own step: two drags in a row are two undos.
      coalesce: false,
    });
    setHistory(recorded);
    return () => recorded.destroy();
  }, [agent]);

  const value = useMemo<TimelineContextValue>(() => {
    const state = () => store.getState();
    const named = (next: Timeline, description: string): Timeline => {
      descriptions.set(next, description);
      return next;
    };
    const nameOf = (clip: Clip): string => clipName(clip, state().assets);
    const find = (ref: string): Clip => {
      const { timeline, assets } = state();
      const wanted = ref.trim().toLowerCase();
      const found =
        timeline.clips.find((clip) => clip.id === ref) ??
        timeline.clips.find((clip) => clipName(clip, assets).toLowerCase() === wanted);
      if (found === undefined) {
        const names = timeline.clips.map((clip) => clipName(clip, assets)).join(', ');
        throw new Error(`No clip "${ref}" on the timeline. Its clips: ${names}.`);
      }
      return found;
    };
    /** The clips an edit acts on: the one named, or the chosen ones. */
    const targets = (ref: string | undefined): Clip[] => {
      if (ref !== undefined) return [find(ref)];
      const ids = selectedClipIds(state().selection);
      const clips = state().timeline.clips.filter((clip) => ids.includes(clip.id));
      if (clips.length === 0) throw new Error('No clip is selected. Name the clip.');
      return clips;
    };
    const describeMany = (clips: Clip[]): string =>
      clips.length === 1 ? nameOf(clips[0] as Clip) : `${clips.length} clips`;
    const unlocked = (clips: Clip[]): Clip[] =>
      clips.filter((clip) => !state().timeline.tracks[clip.track].locked);

    const commands: TimelineCommands = {
      split(ref, time) {
        const [clip] = targets(ref);
        if (clip === undefined) return null;
        const at = time ?? state().time;
        const id = state().newId('c');
        const next = splitClip(state().timeline, clip.id, at, id);
        if (next === null) return null;
        pendingSelection.current = [id];
        return named(next, `Split ${nameOf(clip)} at ${formatTimecode(at)}`);
      },
      duplicate(ref) {
        const clips = targets(ref);
        let next = state().timeline;
        const ids: string[] = [];
        for (const clip of clips) {
          const id = state().newId('c');
          next = duplicateClip(next, clip.id, id) ?? next;
          ids.push(id);
        }
        pendingSelection.current = ids;
        return named(next, `Duplicated ${describeMany(clips)}`);
      },
      remove(ref) {
        const clips = unlocked(targets(ref));
        if (clips.length === 0) return null;
        let next = state().timeline;
        for (const clip of clips) next = removeClip(next, clip.id) ?? next;
        return named(next, `Deleted ${describeMany(clips)}`);
      },
      rippleDelete(ref) {
        const clips = unlocked(targets(ref));
        if (clips.length === 0) return null;
        return named(
          rippleDelete(
            state().timeline,
            clips.map((clip) => clip.id),
          ),
          `Deleted ${describeMany(clips)} and closed the gap`,
        );
      },
      move(ref, start) {
        const clip = find(ref);
        const placed = dragClip({
          timeline: state().timeline,
          assets: state().assets,
          id: clip.id,
          mode: 'move',
          delta: start - clip.start,
          points: [],
          snapDistance: 0,
        });
        return place(clip, placed, `Moved ${nameOf(clip)} to ${formatTimecode(placed.start)}`);
      },
      trim(ref, start, end) {
        const clip = find(ref);
        const first = dragClip({
          timeline: state().timeline,
          assets: state().assets,
          id: clip.id,
          mode: 'start',
          delta: start - clip.start,
          points: [],
          snapDistance: 0,
        });
        const trimmedStart = withGeometry(state().timeline, clip.id, first);
        const second = dragClip({
          timeline: trimmedStart,
          assets: state().assets,
          id: clip.id,
          mode: 'end',
          delta: end - (first.start + first.duration),
          points: [],
          snapDistance: 0,
        });
        return named(
          withGeometry(trimmedStart, clip.id, second),
          `Trimmed ${nameOf(clip)} to ${formatTimecode(second.duration)}`,
        );
      },
      nudge(seconds) {
        const clips = targets(undefined);
        const { timeline, delta } = moveClips(
          state().timeline,
          clips.map((clip) => clip.id),
          seconds,
        );
        if (delta === 0) return null;
        const frames = Math.round(Math.abs(delta) * state().fps);
        const amount =
          Math.abs(delta) >= 1
            ? `${Math.abs(delta)}s`
            : `${frames} frame${frames === 1 ? '' : 's'}`;
        return named(
          timeline,
          `Nudged ${describeMany(clips)} ${delta > 0 ? 'later' : 'earlier'} by ${amount}`,
        );
      },
      set(ref, field, value) {
        const clip = find(ref);
        if (state().timeline.tracks[clip.track].locked) {
          throw new Error(`${nameOf(clip)} is on a locked track.`);
        }
        const before = (clip as unknown as Record<string, unknown>)[field];
        const next = setClipField(state().timeline, clip.id, field, value);
        const after = (
          next.clips.find((item) => item.id === clip.id) as unknown as Record<string, unknown>
        )[field];
        if (before === after) return null;
        return named(next, `Set ${nameOf(clip)} ${field} to ${String(after)}`);
      },
      moveToTrack(ref, track, start) {
        const clip = find(ref);
        const next = moveToTrack(state().timeline, clip.id, track, start ?? clip.start);
        if (next === null) {
          throw new Error(`${nameOf(clip)} cannot go on that track.`);
        }
        const trackName = state().trackList.find((item) => item.id === track)?.name ?? track;
        return named(next, `Moved ${nameOf(clip)} to ${trackName}`);
      },
      copy() {
        const ids = selectedClipIds(state().selection);
        if (ids.length > 0) state().setClipboard(copyClips(state().timeline, ids));
      },
      cut() {
        const clips = unlocked(targets(undefined));
        if (clips.length === 0) return null;
        state().setClipboard(
          copyClips(
            state().timeline,
            clips.map((clip) => clip.id),
          ),
        );
        let next = state().timeline;
        for (const clip of clips) next = removeClip(next, clip.id) ?? next;
        return named(next, `Cut ${describeMany(clips)}`);
      },
      paste() {
        const copied = state().clipboard;
        if (copied.length === 0) return null;
        const { timeline, ids } = pasteClips(state().timeline, copied, state().time, () =>
          state().newId('c'),
        );
        pendingSelection.current = ids;
        return named(
          timeline,
          `Pasted ${copied.length === 1 ? nameOf(copied[0]!.clip) : `${copied.length} clips`}`,
        );
      },
      addMarker(time) {
        const at = time ?? state().time;
        const next = addMarker(state().timeline, at, state().newId('mk'), state().fps);
        return next === null ? null : named(next, `Added a marker at ${formatTimecode(at)}`);
      },
      removeMarker(ref) {
        const marker = state().timeline.markers.find(
          (item) => item.id === ref || item.label.toLowerCase() === ref.trim().toLowerCase(),
        );
        if (marker === undefined) throw new Error(`No marker "${ref}".`);
        const next = removeMarker(state().timeline, marker.id);
        return next === null ? null : named(next, `Deleted ${marker.label}`);
      },
      setTrack(track, setting, on) {
        const timeline = state().timeline;
        if (timeline.tracks[track][setting] === on) return null;
        const trackName = state().trackList.find((item) => item.id === track)?.name ?? track;
        return named(
          {
            ...timeline,
            tracks: { ...timeline.tracks, [track]: { ...timeline.tracks[track], [setting]: on } },
          },
          `${SWITCH_WORD[setting][on ? 0 : 1]} ${trackName}`,
        );
      },
      select(ref) {
        state().selectClip(find(ref).id);
      },
      selectMany(refs) {
        state().selectClips(refs.map((ref) => find(ref).id));
      },
      seek: (time) => state().seek(time),
      play: () => state().setPlaying(true),
      pause: () => state().setPlaying(false),
      setRate: (rate) => state().setRate(Math.max(-4, Math.min(4, rate))),
      setZoom: (zoom) => state().setZoom(zoom),
      fit() {
        const width = viewportRef.current?.clientWidth ?? 0;
        if (width > 0) state().toggleFit(width);
      },
    };

    const place = (clip: Clip, geometry: DragResult, description: string): Timeline | null => {
      if (geometry.start === clip.start && geometry.duration === clip.duration) return null;
      return named(withGeometry(state().timeline, clip.id, geometry), description);
    };

    return {
      store,
      apiRef,
      rootRef,
      viewportRef,
      commands,
      history,
      describe: (timeline) => descriptions.get(timeline),
      name: named,
      chooseAfter: (ids) => {
        pendingSelection.current = ids;
      },
      accept(next) {
        state().setTimeline(next);
        if (pendingSelection.current !== null) {
          state().selectClips(pendingSelection.current);
          pendingSelection.current = null;
        }
        // The page keeps working if saving fails; the next edit saves everything again.
        source.saveTimeline(next).catch(() => {});
      },
    };
  }, [store, descriptions, history, source]);

  return <TimelineContext value={value}>{children}</TimelineContext>;
}

function withGeometry(timeline: Timeline, id: string, geometry: DragResult): Timeline {
  return {
    ...timeline,
    clips: timeline.clips.map((clip) =>
      clip.id !== id
        ? clip
        : isMediaClip(clip) || isOverlayClip(clip)
          ? { ...clip, start: geometry.start, duration: geometry.duration, in: geometry.in }
          : { ...clip, start: geometry.start, duration: geometry.duration },
    ),
  };
}

export function useTimelineStoreApi(): StoreApi<TimelineStore> {
  return useTimelineContext().store;
}

export function useTimeline<T>(selector: (state: TimelineStore) => T): T {
  return useStore(useTimelineStoreApi(), selector);
}

/** For the timeline component itself: the pieces it wires to the primitive. */
export function useTimelineWiring() {
  const { apiRef, rootRef, viewportRef, commands, accept } = useTimelineContext();
  return { apiRef, rootRef, viewportRef, commands, accept };
}

export interface UndoState {
  canUndo: boolean;
  canRedo: boolean;
  /** What undo would take back, like "Split Plating.mp4 at 00:18.00". */
  undoLabel: string | undefined;
  redoLabel: string | undefined;
}

const NOTHING: UndoState = {
  canUndo: false,
  canRedo: false,
  undoLabel: undefined,
  redoLabel: undefined,
};

/** Whether there is anything to undo or redo, and what. */
export function useUndoState(): UndoState {
  const { history, describe } = useTimelineContext();
  const snapshot = useRef(NOTHING);
  const read = (): UndoState => {
    if (history === null) return NOTHING;
    const entries = history.entries().filter((entry) => !entry.reverted);
    const position = history.position();
    const label = (index: number): string | undefined => {
      const entry = history.entries()[index];
      return entry === undefined ? undefined : describe(entry.value as Timeline);
    };
    const next: UndoState = {
      canUndo: position > 0 && entries.length > 0,
      canRedo: position < history.entries().length,
      undoLabel: label(position - 1),
      redoLabel: label(position),
    };
    const previous = snapshot.current;
    if (
      previous.canUndo === next.canUndo &&
      previous.canRedo === next.canRedo &&
      previous.undoLabel === next.undoLabel &&
      previous.redoLabel === next.redoLabel
    ) {
      return previous;
    }
    snapshot.current = next;
    return next;
  };
  return useSyncExternalStore(
    (listener) => (history === null ? () => {} : history.subscribe(listener)),
    read,
    () => NOTHING,
  );
}

/**
 * What the controls, the shortcuts, the player and the left panel do to the timeline. Every edit
 * goes through the timeline primitive, so it is recorded with who made it; a press passes its
 * event on.
 */
export function useTimelineActions() {
  const { store, apiRef, commands, history, name, chooseAfter } = useTimelineContext();

  return useMemo(() => {
    const state = () => store.getState();
    const apply = (next: Timeline | null, reason: string, event?: Event): boolean =>
      apiRef.current?.apply(next, reason, event) ?? false;
    const attempt = (edit: () => Timeline | null, reason: string, event?: Event): boolean => {
      try {
        return apply(edit(), reason, event);
      } catch {
        // A control is only enabled when its edit can happen; nothing to report.
        return false;
      }
    };
    const jumpTo = (time: number | undefined) => {
      if (time !== undefined) state().seek(time);
    };
    return {
      undo: async () => {
        if (history === null || history.position() === 0) return;
        await history.seek(history.position() - 1);
      },
      redo: async () => {
        if (history === null || history.position() >= history.entries().length) return;
        await history.seek(history.position() + 1);
      },
      split: (event?: Event) => attempt(() => commands.split(), 'split', event),
      splitAt: (clip: string, time: number, event?: Event) =>
        attempt(() => commands.split(clip, time), 'split', event),
      duplicate: (event?: Event) => attempt(() => commands.duplicate(), 'duplicate', event),
      /** Deletes the chosen clips, or the chosen marker. */
      remove: (event?: Event) => {
        const marker = selectedMarkerId(state().selection);
        if (marker !== null) return attempt(() => commands.removeMarker(marker), 'remove', event);
        return attempt(() => commands.remove(), 'remove', event);
      },
      rippleDelete: (event?: Event) => attempt(() => commands.rippleDelete(), 'remove', event),
      /** Moves the chosen clips, or the chosen marker, by `seconds`. */
      nudge: (seconds: number, event?: Event) => {
        const id = selectedMarkerId(state().selection);
        const marker = state().timeline.markers.find((item) => item.id === id);
        if (marker === undefined) return attempt(() => commands.nudge(seconds), 'nudge', event);
        const time = Math.max(0, marker.time + seconds);
        const next = moveMarker(state().timeline, marker.id, time);
        if (next === null || time === marker.time) return false;
        const amount = Math.abs(seconds) >= 1 ? '1 second' : '1 frame';
        return apply(
          name(next, `Nudged ${marker.label} ${seconds > 0 ? 'later' : 'earlier'} by ${amount}`),
          'nudge',
          event,
        );
      },
      copy: () => commands.copy(),
      cut: (event?: Event) => attempt(() => commands.cut(), 'remove', event),
      paste: (event?: Event) => attempt(() => commands.paste(), 'insert', event),
      /** Sets one field of a clip (Inspect). */
      setField: (clip: string, field: string, value: unknown, event?: Event) =>
        attempt(() => commands.set(clip, field, value), 'input', event),
      setTrack: (track: TrackId, setting: TrackSwitch, on: boolean, event?: Event) =>
        attempt(() => commands.setTrack(track, setting, on), 'press', event),
      setTrackVolume: (track: TrackId, volume: number, event?: Event) => {
        const timeline = state().timeline;
        const level = Math.round(Math.min(100, Math.max(0, volume)));
        if (timeline.tracks[track].volume === level) return;
        const trackName = state().trackList.find((item) => item.id === track)?.name ?? track;
        apply(
          name(
            {
              ...timeline,
              tracks: { ...timeline.tracks, [track]: { ...timeline.tracks[track], volume: level } },
            },
            `Set ${trackName} volume to ${level}%`,
          ),
          'input',
          event,
        );
      },
      moveToTrack: (clip: string, track: TrackId, start: number, event?: Event) =>
        attempt(() => commands.moveToTrack(clip, track, start), 'drag', event),
      /** Commits a drag of one clip in the timeline. */
      place: (
        clip: string,
        geometry: DragResult,
        mode: 'move' | 'start' | 'end',
        event?: Event,
      ) => {
        const current = state().timeline.clips.find((item) => item.id === clip);
        if (current === undefined) return false;
        if (mode === 'move')
          return attempt(() => commands.move(clip, geometry.start), 'drag', event);
        return attempt(
          () => commands.trim(clip, geometry.start, geometry.start + geometry.duration),
          'drag',
          event,
        );
      },
      /** Moves a clip to start at a time, in seconds (Inspect). */
      setStart: (clip: string, start: number, event?: Event) =>
        attempt(() => commands.move(clip, start), 'input', event),
      /** Makes a clip run so many seconds from where it starts (Inspect). */
      setLength: (clip: string, duration: number, event?: Event) => {
        const current = state().timeline.clips.find((item) => item.id === clip);
        if (current === undefined) return false;
        return attempt(
          () => commands.trim(clip, current.start, current.start + duration),
          'input',
          event,
        );
      },
      /** Commits a drag of several chosen clips together. */
      placeMany: (ids: string[], delta: number, event?: Event) => {
        const { timeline, delta: moved } = moveClips(state().timeline, ids, delta);
        if (moved === 0) return false;
        return apply(name(timeline, `Moved ${ids.length} clips`), 'drag', event);
      },
      addTitle: (style: TextStyle, event?: Event, text?: string) => {
        const id = state().newId('x');
        const next = addTitle(state().timeline, style, state().time, id, text);
        const added = next.clips.find((clip) => clip.id === id) as TextClip;
        chooseAfter([id]);
        apply(name(next, `Added text "${added.text}"`), 'insert', event);
        state().seek(added.start + Math.min(1, added.duration / 2));
      },
      /** Plays a clip once from its start, stopping at its end: shows what a change did. */
      replay: (clip: string) => {
        if (!state().replayOnChange) return;
        const current = state().timeline.clips.find((item) => item.id === clip);
        if (current !== undefined) state().playRange(current.start, clipEnd(current));
      },
      /**
       * Takes a file out of the media, with every clip that uses it as one undoable edit. The
       * caller stores the removal through the data source.
       */
      removeFile: (asset: MediaAsset, event?: Event) => {
        const count = clipsUsing(state().timeline, asset.id);
        if (count > 0) {
          apply(
            name(
              removeClipsUsing(state().timeline, asset.id),
              `Deleted ${asset.name} and ${count} clip${count === 1 ? '' : 's'}`,
            ),
            'remove',
            event,
          );
        }
        state().removeAsset(asset.id);
      },
      /** Gives a text another style's look, as one undoable edit. Not on a locked track. */
      setTextStyle: (clip: string, style: TextStyle, event?: Event) => {
        const current = state().timeline.clips.find((item) => item.id === clip);
        if (current === undefined || !isTextClip(current) || current.style === style) return false;
        if (state().timeline.tracks.text.locked) return false;
        return apply(
          name(
            setTextStyle(state().timeline, clip, style),
            `Made "${current.text}" a ${TEXT_STYLE_NAMES[style].toLowerCase()}`,
          ),
          'input',
          event,
        );
      },
      /** Adds a blank clip of `seconds` on the video track, at the playhead, and selects it. */
      addBlank: (seconds: number, event?: Event) => {
        const id = state().newId('b');
        const next = addBlank(state().timeline, state().time, seconds, id);
        chooseAfter([id]);
        apply(name(next, `Added a ${seconds}s blank`), 'insert', event);
      },
      /** Adds a file from the media at the playhead, on its track or over the video. */
      addMedia: (asset: MediaAsset, where: 'track' | 'overlay', event?: Event, at?: number) => {
        const { timeline, id } = addMedia(
          state().timeline,
          asset,
          where,
          at ?? state().time,
          state().newId('c'),
        );
        chooseAfter([id]);
        apply(
          name(timeline, `Added ${asset.name}${where === 'overlay' ? ' over the video' : ''}`),
          'insert',
          event,
        );
      },
      editCue: (cue: string, text: string, event?: Event) => {
        const next = editCue(state().timeline, cue, text);
        const at = state().timeline.cues.find((item) => item.id === cue)?.start ?? 0;
        if (next !== null)
          apply(name(next, `Edited a caption at ${formatTimecode(at)}`), 'input', event);
      },
      setCaptionStyle: (style: CaptionStyle, event?: Event) => {
        const timeline = state().timeline;
        if (timeline.captionStyle === style) return;
        apply(
          name({ ...timeline, captionStyle: style }, `Set captions to ${style}`),
          'item-press',
          event,
        );
      },
      addMarker: (event?: Event) => attempt(() => commands.addMarker(), 'insert', event),
      moveMarker: (id: string, time: number, event?: Event) => {
        const marker = state().timeline.markers.find((item) => item.id === id);
        const next = moveMarker(state().timeline, id, time);
        if (marker === undefined || next === null || marker.time === Math.max(0, time)) return;
        apply(
          name(next, `Moved ${marker.label} to ${formatTimecode(Math.max(0, time))}`),
          'drag',
          event,
        );
      },
      renameMarker: (id: string, label: string, event?: Event) => {
        const next = renameMarker(state().timeline, id, label);
        if (next !== null) apply(name(next, `Named a marker "${label.trim()}"`), 'input', event);
      },
      removeMarker: (id: string, event?: Event) =>
        attempt(() => commands.removeMarker(id), 'remove', event),
      nextMarker: () => jumpTo(nextMarker(state().timeline.markers, state().time)?.time),
      previousMarker: () => jumpTo(previousMarker(state().timeline.markers, state().time)?.time),
      setRatio: (ratio: AspectRatio, event?: Event) => {
        const timeline = state().timeline;
        if (timeline.ratio === ratio) return;
        apply(name({ ...timeline, ratio }, `Set aspect ratio to ${ratio}`), 'item-press', event);
      },
      /** Moves a title or an overlay in the player, to a share of the frame's width and height. */
      moveTitle: (clip: string, x: number, y: number, event?: Event) => {
        const timeline = state().timeline;
        const title = timeline.clips.find((item) => item.id === clip);
        if (title === undefined || title.track !== 'text') return;
        if (title.x === x && title.y === y) return;
        apply(
          name(
            {
              ...timeline,
              clips: timeline.clips.map((item) =>
                item.id === clip && item.track === 'text' ? { ...item, x, y } : item,
              ),
            },
            `Moved "${clipName(title, state().assets)}" in the player`,
          ),
          'drag',
          event,
        );
      },
      togglePlaying: () => state().setPlaying(!state().playing),
      /** J, K or L. */
      shuttle: (key: 'j' | 'k' | 'l') =>
        state().setRate(nextRate(state().playing ? state().rate : 0, key)),
      seek: (time: number) => state().seek(time),
      stepFrames: (frames: number) => state().seek(state().time + frames / state().fps),
      toStart: () => state().seek(0),
      toEnd: () => state().seek(timelineLength(state().timeline)),
      zoomIn: () => state().setZoom(stepZoom(state().zoom, 1)),
      zoomOut: () => state().setZoom(stepZoom(state().zoom, -1)),
      fit: () => commands.fit(),
      clearSelection: () => state().select(null),
    };
  }, [store, apiRef, commands, history, name, chooseAfter]);
}

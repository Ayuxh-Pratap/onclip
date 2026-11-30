import { createStore, type StoreApi } from 'zustand/vanilla';
import type { MediaAsset, Timeline, Track, VideoProject } from '@/data';
import { tokens } from '@/design-system/tokens';
import type { Copied } from './editing';
import { clampZoom, fitZoom, timelineLength } from './timeline';

/** What is selected: one or more clips, one line of captions, or one marker. */
export type Selection =
  | { kind: 'clip'; ids: string[] }
  | { kind: 'cue'; id: string }
  | { kind: 'marker'; id: string }
  | null;

/** The chosen marker's id, or none. */
export const selectedMarkerId = (selection: Selection): string | null =>
  selection?.kind === 'marker' ? selection.id : null;

/** The chosen clips' ids, or none. */
export const selectedClipIds = (selection: Selection): string[] =>
  selection?.kind === 'clip' ? selection.ids : [];

export const isClipSelected = (selection: Selection, id: string): boolean =>
  selection?.kind === 'clip' && selection.ids.includes(id);

/** The clip an inspector shows: the one chosen, when exactly one is. */
export const soleClipId = (selection: Selection): string | null =>
  selection?.kind === 'clip' && selection.ids.length === 1 ? (selection.ids[0] ?? null) : null;

export interface TimelineState {
  /** The edits. Changed only through the timeline component, so history records each one. */
  timeline: Timeline;
  fps: number;
  trackList: Track[];
  assets: MediaAsset[];
  selection: Selection;
  /** The playhead, in seconds. */
  time: number;
  /** Playing, at `rate`. */
  playing: boolean;
  /** How fast playback runs, and which way: 1 forward, -2 backward at twice the speed. */
  rate: number;
  /** While a stretch replays (after a change in Inspect): where playback stops. */
  playTo: number | null;
  /** A change in Inspect plays its clip again from the start. */
  replayOnChange: boolean;
  /**
   * Files taken out of the media in this session. They stay in `assets`, so a clip that undo
   * brings back can still be named, but the media no longer offers them.
   */
  removedAssets: string[];
  loop: boolean;
  snap: boolean;
  /** Pixels per second. */
  zoom: number;
  /** After a fit: the zoom a second fit goes back to. Null when there is none. */
  fitReturn: number | null;
  /** Where a dragged clip's edge has snapped, for the snap line; null while nothing has. */
  snapLine: number | null;
  /** The clips last copied or cut, for paste. */
  clipboard: Copied[];
  /** Files coming in from an import, with how far each is, in percent. Empty when none is. */
  importing: { name: string; progress: number }[];
  /** While several chosen clips are dragged: which, and how far so far. */
  groupDrag: { ids: string[]; delta: number } | null;
}

export interface TimelineActions {
  setTimeline: (timeline: Timeline) => void;
  select: (selection: Selection) => void;
  /** Chooses one clip, or none. */
  selectClip: (id: string | null) => void;
  /** Adds a clip to the chosen ones, or takes it away (Shift+click). */
  toggleClip: (id: string) => void;
  selectClips: (ids: string[]) => void;
  seek: (time: number) => void;
  setPlaying: (playing: boolean) => void;
  /** Plays at `rate` (0 stops). */
  setRate: (rate: number) => void;
  /** Moves the playhead on by `seconds` of playback, at the rate. */
  advance: (seconds: number) => void;
  /** Plays from `start` once, stopping at `end`: a replay of a clip after it changes. */
  playRange: (start: number, end: number) => void;
  setReplayOnChange: (on: boolean) => void;
  /** Stops offering a file from the media (see `removedAssets`). */
  removeAsset: (id: string) => void;
  setLoop: (loop: boolean) => void;
  setSnap: (snap: boolean) => void;
  setZoom: (zoom: number) => void;
  /** Fits the whole timeline into `width` pixels; a second call goes back to the zoom before. */
  toggleFit: (width: number) => void;
  setSnapLine: (time: number | null) => void;
  setClipboard: (copied: Copied[]) => void;
  setImporting: (importing: { name: string; progress: number }[]) => void;
  setGroupDrag: (drag: { ids: string[]; delta: number } | null) => void;
  /** Files added to the project's media (an import). */
  addAssets: (assets: MediaAsset[]) => void;
  /** An id for a new clip, caption or marker. */
  newId: (prefix: string) => string;
}

export type TimelineStore = TimelineState & TimelineActions;

/** Where the sample project opens: the lower third selected, a few seconds in. */
const OPENING = { time: 7, selection: 'x2' };

export function createTimelineStore(
  video: VideoProject,
  initial: Partial<TimelineState> = {},
): StoreApi<TimelineStore> {
  let counter = 0;
  const hasOpening = video.timeline.clips.some((clip) => clip.id === OPENING.selection);

  /** The selection, without anything the timeline no longer has. */
  const kept = (timeline: Timeline, selection: Selection): Selection => {
    if (selection === null) return null;
    if (selection.kind === 'cue') {
      return timeline.cues.some((cue) => cue.id === selection.id) ? selection : null;
    }
    if (selection.kind === 'marker') {
      return timeline.markers.some((marker) => marker.id === selection.id) ? selection : null;
    }
    const ids = selection.ids.filter((id) => timeline.clips.some((clip) => clip.id === id));
    return ids.length === 0
      ? null
      : ids.length === selection.ids.length
        ? selection
        : { kind: 'clip', ids };
  };

  return createStore<TimelineStore>()((set, get) => ({
    timeline: video.timeline,
    fps: video.fps,
    trackList: video.tracks,
    assets: video.assets,
    selection: hasOpening ? { kind: 'clip', ids: [OPENING.selection] } : null,
    time: hasOpening ? OPENING.time : 0,
    playing: false,
    rate: 0,
    playTo: null,
    replayOnChange: true,
    removedAssets: [],
    loop: false,
    snap: true,
    zoom: tokens.layout.timelineZoom,
    snapLine: null,
    fitReturn: null,
    clipboard: [],
    groupDrag: null,
    importing: [],
    ...initial,

    setTimeline: (timeline) => set({ timeline, selection: kept(timeline, get().selection) }),
    select: (selection) => set({ selection }),
    selectClip: (id) => set({ selection: id === null ? null : { kind: 'clip', ids: [id] } }),
    toggleClip: (id) => {
      const ids = selectedClipIds(get().selection);
      const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
      set({ selection: next.length === 0 ? null : { kind: 'clip', ids: next } });
    },
    selectClips: (ids) => set({ selection: ids.length === 0 ? null : { kind: 'clip', ids } }),
    seek: (time) => {
      const next = Math.min(timelineLength(get().timeline), Math.max(0, time));
      if (get().playTo !== null) set({ playTo: null });
      if (next !== get().time) set({ time: next });
    },
    setPlaying: (playing) => get().setRate(playing ? 1 : 0),
    setRate: (rate) => {
      const { time, timeline } = get();
      const length = timelineLength(timeline);
      // The person's own play or pause ends a replay.
      if (get().playTo !== null) set({ playTo: null });
      if (rate === 0) {
        set({ rate: 0, playing: false });
        return;
      }
      // Playing on from an end that has nothing past it starts again from the other end.
      if (rate > 0 && time >= length - 0.01) set({ rate, playing: true, time: 0 });
      else if (rate < 0 && time <= 0.01) set({ rate, playing: true, time: length });
      else set({ rate, playing: true });
    },
    advance: (seconds) => {
      const { playing, rate, time, timeline, loop, playTo } = get();
      if (!playing || rate === 0) return;
      const length = timelineLength(timeline);
      const next = time + seconds * rate;
      if (playTo !== null && next >= playTo) {
        set({ time: playTo, playing: false, rate: 0, playTo: null });
        return;
      }
      if (next >= 0 && next < length) set({ time: next });
      else if (loop) set({ time: rate > 0 ? 0 : length });
      else set({ time: rate > 0 ? length : 0, playing: false, rate: 0 });
    },
    playRange: (start, end) => {
      const length = timelineLength(get().timeline);
      const from = Math.min(length, Math.max(0, start));
      set({ time: from, playing: true, rate: 1, playTo: Math.min(length, Math.max(from, end)) });
    },
    setReplayOnChange: (replayOnChange) => set({ replayOnChange }),
    removeAsset: (id) => {
      if (!get().removedAssets.includes(id)) set({ removedAssets: [...get().removedAssets, id] });
    },
    setLoop: (loop) => set({ loop }),
    setSnap: (snap) => set({ snap }),
    setZoom: (zoom) => {
      const next = clampZoom(zoom);
      if (next !== get().zoom) set({ zoom: next, fitReturn: null });
    },
    toggleFit: (width) => {
      const { zoom, fitReturn, timeline } = get();
      if (fitReturn !== null) {
        set({ zoom: fitReturn, fitReturn: null });
        return;
      }
      const fitted = fitZoom(width, timelineLength(timeline));
      // Already fitted: nothing to go back to.
      if (fitted !== zoom) set({ zoom: fitted, fitReturn: zoom });
    },
    setSnapLine: (snapLine) => {
      if (get().snapLine !== snapLine) set({ snapLine });
    },
    setClipboard: (clipboard) => set({ clipboard }),
    setGroupDrag: (groupDrag) => set({ groupDrag }),
    setImporting: (importing) => set({ importing }),
    addAssets: (assets) => set({ assets: [...get().assets, ...assets] }),
    newId: (prefix) => {
      const { clips, cues, markers } = get().timeline;
      const taken = new Set([...clips, ...cues, ...markers].map((item) => item.id));
      let id: string;
      do {
        counter += 1;
        id = `${prefix}${counter}`;
      } while (taken.has(id));
      return id;
    },
  }));
}

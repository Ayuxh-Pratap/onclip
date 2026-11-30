// The timeline's rules, as pure functions over the data. Every edit returns a new timeline and
// leaves the one it was given alone, so history can keep each version.
import type {
  BlankClip,
  Clip,
  MediaAsset,
  MediaClip,
  OverlayClip,
  TextClip,
  TextStyle,
  Timeline,
  TrackId,
} from '@/data';
import { tokens } from '@/design-system/tokens';

/** A timeline is never shorter than this, so an empty one still has room to work in. */
const MIN_LENGTH = 30;
/** A cut closer than this to either edge of a clip would leave a sliver. */
const SPLIT_MARGIN = 0.05;
/** The shortest a trim may leave a clip. */
const MIN_DURATION = 0.2;
/** A new title's length. */
const TITLE_DURATION = 3;

const EPSILON = 1e-6;

/** A clip cut from a file on its own track: it has a source point, a speed and a file length. */
export const isMediaClip = (clip: Clip): clip is MediaClip => 'speed' in clip;
/** A title. */
export const isTextClip = (clip: Clip): clip is TextClip => 'font' in clip;
/** A photo, a second video or an element over the video. */
export const isOverlayClip = (clip: Clip): clip is OverlayClip => 'overlay' in clip;
/** A stretch of plain colour on the video track. */
export const isBlankClip = (clip: Clip): clip is BlankClip => 'blank' in clip;

/** A timeline with nothing on it: every track on and unlocked, at full level. */
export function emptyTimeline(): Timeline {
  const on = { muted: false, hidden: false, locked: false, volume: 100 };
  return {
    ratio: '16:9',
    clips: [],
    cues: [],
    captionStyle: 'box',
    markers: [],
    tracks: {
      text: { ...on },
      video: { ...on },
      voice: { ...on },
      music: { ...on },
      caption: { ...on },
    },
  };
}

export const clipEnd = (clip: { start: number; duration: number }): number =>
  clip.start + clip.duration;

export function timelineLength(timeline: Timeline): number {
  return Math.max(
    MIN_LENGTH,
    ...timeline.clips.map(clipEnd),
    ...timeline.cues.map((cue) => cue.end),
  );
}

export function clipsOn(timeline: Timeline, track: TrackId): Clip[] {
  return timeline.clips.filter((clip) => clip.track === track).sort((a, b) => a.start - b.start);
}

/** The clips on a track that play at a time: from their start, up to but not at their end. */
export function activeAt(timeline: Timeline, track: TrackId, time: number): Clip[] {
  return clipsOn(timeline, track).filter((clip) => time >= clip.start && time < clipEnd(clip));
}

export function clipName(clip: Clip, assets: readonly MediaAsset[]): string {
  if (isTextClip(clip)) return clip.text;
  if (isBlankClip(clip)) return 'Blank';
  return assets.find((asset) => asset.id === clip.assetId)?.name ?? clip.id;
}

/** What a clip is, as its icon shows it on the timeline and in the left panel. */
export type ClipKind = 'text' | 'photo' | 'video' | 'shape' | 'blank' | 'voice' | 'music';

const OVERLAY_KIND = { photo: 'photo', video: 'video', element: 'shape' } as const;

export function clipKind(clip: Clip): ClipKind {
  if (isTextClip(clip)) return 'text';
  if (isOverlayClip(clip)) return OVERLAY_KIND[clip.overlay];
  if (isBlankClip(clip)) return 'blank';
  return clip.track;
}

/** Each kind's icon. */
export const CLIP_KIND_ICON = {
  text: 'text',
  photo: 'image',
  video: 'film',
  shape: 'element',
  blank: 'blank',
  voice: 'mic',
  music: 'music',
} as const satisfies Record<ClipKind, string>;

/** Each kind's name, as Inspect says it. */
export const CLIP_KIND_NAMES: Record<ClipKind, string> = {
  text: 'Text',
  photo: 'Photo',
  video: 'Video',
  shape: 'Shape',
  blank: 'Blank',
  voice: 'Voiceover',
  music: 'Music',
};

/** The first time at or after `at` where a clip of `duration` fits on the track. */
export function freeSlot(timeline: Timeline, track: TrackId, at: number, duration: number): number {
  let start = at;
  for (const clip of clipsOn(timeline, track)) {
    if (start + duration <= clip.start + EPSILON) break;
    if (start < clipEnd(clip)) start = clipEnd(clip);
  }
  return start;
}

const withClips = (timeline: Timeline, clips: Clip[]): Timeline => ({ ...timeline, clips });

/** Cuts a clip in two at `time`. The right part is a new clip, `newId`. */
export function splitClip(
  timeline: Timeline,
  id: string,
  time: number,
  newId: string,
): Timeline | null {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined) return null;
  if (time <= clip.start + SPLIT_MARGIN || time >= clipEnd(clip) - SPLIT_MARGIN) return null;
  const left = time - clip.start;
  const right: Clip = isMediaClip(clip)
    ? {
        ...clip,
        id: newId,
        start: time,
        duration: clip.duration - left,
        in: clip.in + left * clip.speed,
      }
    : isOverlayClip(clip)
      ? { ...clip, id: newId, start: time, duration: clip.duration - left, in: clip.in + left }
      : { ...clip, id: newId, start: time, duration: clip.duration - left };
  return withClips(timeline, [
    ...timeline.clips.map((item) => (item.id === id ? { ...item, duration: left } : item)),
    right,
  ]);
}

/** Copies a clip into the first free slot after it. */
export function duplicateClip(timeline: Timeline, id: string, newId: string): Timeline | null {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined) return null;
  const start = freeSlot(timeline, clip.track, clipEnd(clip), clip.duration);
  return withClips(timeline, [...timeline.clips, { ...clip, id: newId, start }]);
}

export function removeClip(timeline: Timeline, id: string): Timeline | null {
  if (!timeline.clips.some((item) => item.id === id)) return null;
  return withClips(
    timeline,
    timeline.clips.filter((item) => item.id !== id),
  );
}

type TitlePreset = Pick<TextClip, 'text' | 'size' | 'weight' | 'x' | 'y' | 'animation'>;

const TITLE_PRESETS: Record<TextStyle, TitlePreset> = {
  title: { text: 'New title', size: 72, weight: 700, x: 0.5, y: 0.45, animation: 'rise' },
  lower: { text: 'Name · Role', size: 30, weight: 600, x: 0.28, y: 0.83, animation: 'fade' },
  plain: { text: 'A line of text', size: 36, weight: 500, x: 0.5, y: 0.5, animation: 'fade' },
  quote: {
    text: '“Good sauce takes time.”',
    size: 44,
    weight: 600,
    x: 0.5,
    y: 0.5,
    animation: 'fade',
  },
};

/** Adds a title in a preset style at the first free time from `at`. */
export function addTitle(
  timeline: Timeline,
  style: TextStyle,
  at: number,
  id: string,
  text?: string,
): Timeline {
  const preset = TITLE_PRESETS[style];
  const title: TextClip = {
    id,
    track: 'text',
    start: freeSlot(timeline, 'text', at, TITLE_DURATION),
    duration: TITLE_DURATION,
    font: 'Inter',
    // A new title starts in the design's primary text colour; the person can change it.
    color: tokens.color.textPrimary,
    style,
    ...preset,
    text: text ?? preset.text,
  };
  return withClips(timeline, [...timeline.clips, title]);
}

/** Each text style's name, as Inspect and the undo label say it. */
export const TEXT_STYLE_NAMES: Record<TextStyle, string> = {
  title: 'Title',
  lower: 'Lower third',
  plain: 'Caption',
  quote: 'Quote',
};

/**
 * Gives a text the size, weight, place and entrance of `style` (a title, a lower third, a
 * caption, a quote), keeping its words, font and colour.
 */
export function setTextStyle(timeline: Timeline, id: string, style: TextStyle): Timeline {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined || !isTextClip(clip)) throw new Error(`"${id}" is not a text.`);
  // The preset's sample words are not the person's: only its look is taken.
  const { size, weight, x, y, animation } = TITLE_PRESETS[style];
  const look = { size, weight, x, y, animation };
  return withClips(
    timeline,
    timeline.clips.map((item) => (item.id === id ? { ...clip, ...look, style } : item)),
  );
}

/** Adds a blank clip of `duration` seconds on the video track, at the first free time from `at`. */
export function addBlank(timeline: Timeline, at: number, duration: number, id: string): Timeline {
  const blank: BlankClip = {
    id,
    track: 'video',
    blank: true,
    start: freeSlot(timeline, 'video', at, duration),
    duration,
    color: tokens.color.playerFrame,
  };
  return withClips(timeline, [...timeline.clips, blank]);
}

/** What part of a clip a drag holds: the body moves it, an edge trims it. */
export type DragMode = 'move' | 'start' | 'end';

interface DragInput {
  timeline: Timeline;
  assets: readonly MediaAsset[];
  id: string;
  mode: DragMode;
  /** How far the pointer has moved, in seconds. */
  delta: number;
  /** Times an edge snaps to. */
  points: readonly number[];
  /** How close, in seconds, an edge must come to a point to snap. Zero turns snapping off. */
  snapDistance: number;
}

export interface DragResult {
  start: number;
  duration: number;
  in: number;
  /** The point an edge snapped to, for the snap line. */
  snappedTo: number | null;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

function nearest(value: number, points: readonly number[], distance: number): number | null {
  let best: number | null = null;
  let bestDistance = distance;
  for (const point of points) {
    const gap = Math.abs(point - value);
    if (gap < bestDistance) {
      bestDistance = gap;
      best = point;
    }
  }
  return best;
}

/**
 * Where a clip lands for a drag of `delta` seconds from where it started. It never crosses its
 * neighbours on the track, never trims shorter than 0.2s, and never reaches past either end of
 * its file.
 */
export function dragClip({
  timeline,
  assets,
  id,
  mode,
  delta,
  points,
  snapDistance,
}: DragInput): DragResult {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined) throw new Error(`No clip "${id}" on the timeline.`);
  const others = timeline.clips.filter((item) => item.track === clip.track && item.id !== id);
  const previousEnd = Math.max(
    0,
    ...others.filter((item) => clipEnd(item) <= clip.start + EPSILON).map(clipEnd),
  );
  const nextStart = Math.min(
    Infinity,
    ...others.filter((item) => item.start >= clipEnd(clip) - EPSILON).map((item) => item.start),
  );
  const inPoint = isMediaClip(clip) || isOverlayClip(clip) ? clip.in : 0;
  const speed = isMediaClip(clip) ? clip.speed : 1;
  const length =
    isMediaClip(clip) || isOverlayClip(clip)
      ? (assets.find((asset) => asset.id === clip.assetId)?.length ?? Infinity)
      : Infinity;

  if (mode === 'move') {
    let start = clip.start + delta;
    let snappedTo = nearest(start, points, snapDistance);
    if (snappedTo !== null) start = snappedTo;
    else {
      snappedTo = nearest(start + clip.duration, points, snapDistance);
      if (snappedTo !== null) start = snappedTo - clip.duration;
    }
    return {
      start: clamp(start, previousEnd, nextStart - clip.duration),
      duration: clip.duration,
      in: inPoint,
      snappedTo,
    };
  }

  if (mode === 'end') {
    let end = clipEnd(clip) + delta;
    const snappedTo = nearest(end, points, snapDistance);
    if (snappedTo !== null) end = snappedTo;
    const longest = Math.min(nextStart - clip.start, (length - inPoint) / speed);
    return {
      start: clip.start,
      duration: clamp(end - clip.start, MIN_DURATION, longest),
      in: inPoint,
      snappedTo,
    };
  }

  let start = clip.start + delta;
  const snappedTo = nearest(start, points, snapDistance);
  if (snappedTo !== null) start = snappedTo;
  start = clamp(
    start,
    Math.max(previousEnd, clip.start - inPoint / speed),
    clipEnd(clip) - MIN_DURATION,
  );
  return {
    start,
    duration: clipEnd(clip) - start,
    in: inPoint + (start - clip.start) * speed,
    snappedTo,
  };
}

/** What a dragged clip's edges snap to: the start, the playhead, and every other edge. */
export function snapPoints(timeline: Timeline, exceptId: string, playhead: number): number[] {
  return [
    0,
    playhead,
    ...timeline.clips
      .filter((clip) => clip.id !== exceptId)
      .flatMap((clip) => [clip.start, clipEnd(clip)]),
    ...timeline.cues.flatMap((cue) => [cue.start, cue.end]),
  ];
}

const { timelineZoomMin, timelineZoomMax, timelineZoomStep } = tokens.layout;

/** One zoom step in or out (`direction` 1 or -1), in whole pixels per second. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  return clamp(Math.round(zoom * timelineZoomStep ** direction), timelineZoomMin, timelineZoomMax);
}

export function clampZoom(zoom: number): number {
  return clamp(Math.round(zoom), timelineZoomMin, timelineZoomMax);
}

/** The zoom at which `length` seconds fill `width` pixels. */
export function fitZoom(width: number, length: number): number {
  return clampZoom(width / length);
}

/** How fast the wheel zooms: the zoom grows by e for every this many pixels of wheel. */
const WHEEL_PIXELS_PER_E = 400;

/** The zoom after a turn of the wheel by deltaY pixels: away (negative) zooms in. */
export function wheelZoom(zoom: number, deltaY: number): number {
  return clamp(zoom * Math.exp(-deltaY / WHEEL_PIXELS_PER_E), timelineZoomMin, timelineZoomMax);
}

/** Where to scroll after a zoom so the moment under the pointer stays under it. */
export function scrollAfterZoom({
  scrollLeft,
  pointer,
  from,
  to,
}: {
  scrollLeft: number;
  /** The pointer's distance from the view's leading edge. */
  pointer: number;
  from: number;
  to: number;
}): number {
  const time = (scrollLeft + pointer) / from;
  return Math.max(0, time * to - pointer);
}

export interface Tick {
  time: number;
  major: boolean;
}

/** The ruler's marks: labelled major ticks, wider apart as the zoom drops, with one minor between. */
export function rulerTicks(length: number, zoom: number): Tick[] {
  const major = zoom > 60 ? 1 : zoom > 24 ? 2 : zoom > 12 ? 5 : 10;
  const minor = major / 2;
  const ticks: Tick[] = [];
  for (let index = 0; index * minor <= length + EPSILON; index += 1) {
    ticks.push({ time: index * minor, major: index % 2 === 0 });
  }
  return ticks;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** "01:05.50": minutes, seconds and hundredths. */
export function formatTimecode(time: number): string {
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  const hundredths = Math.floor(Math.round((time % 1) * 1e6) / 1e4);
  return `${pad(minutes)}:${pad(seconds)}.${pad(hundredths)}`;
}

/** "1:15": minutes and seconds. */
export function formatShort(time: number): string {
  return `${Math.floor(time / 60)}:${pad(Math.floor(time % 60))}`;
}

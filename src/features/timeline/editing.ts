// Editing several clips at once: choosing them, moving them together, ripple delete, copy and
// paste, and moving a clip to another track. Pure: each returns a new timeline.
import type { Clip, MediaAsset, MediaClip, OverlayClip, Timeline, TrackId } from '@/data';
import { tokens } from '@/design-system/tokens';
import { clipEnd, freeSlot, isMediaClip, isOverlayClip } from './timeline';

const EPSILON = 1e-6;

/** Adds a clip to the chosen ones, or takes it away if it is there. */
export function toggleSelected(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

/** A box drawn on the lanes: a stretch of time, and the tracks it spans by their order. */
export interface Box {
  from: number;
  to: number;
  /** Indexes into the order of the tracks, top to bottom. */
  top: number;
  bottom: number;
}

/** The clips a box touches. */
export function clipsInBox(timeline: Timeline, order: readonly TrackId[], box: Box): string[] {
  const from = Math.min(box.from, box.to);
  const to = Math.max(box.from, box.to);
  const tracks = new Set(
    order.slice(Math.min(box.top, box.bottom), Math.max(box.top, box.bottom) + 1),
  );
  return timeline.clips
    .filter((clip) => tracks.has(clip.track) && clip.start < to && clipEnd(clip) > from)
    .map((clip) => clip.id);
}

/**
 * Moves clips by `delta` seconds together. They stop where any of them would meet a clip that
 * is not moving, or the start. Clips on locked tracks stay. Returns how far they went.
 */
export function moveClips(
  timeline: Timeline,
  ids: readonly string[],
  delta: number,
): { timeline: Timeline; delta: number } {
  const moving = new Set(
    ids.filter((id) => {
      const clip = timeline.clips.find((item) => item.id === id);
      return clip !== undefined && !timeline.tracks[clip.track].locked;
    }),
  );
  let low = -Infinity;
  let high = Infinity;
  for (const clip of timeline.clips) {
    if (!moving.has(clip.id)) continue;
    const others = timeline.clips.filter(
      (item) => item.track === clip.track && !moving.has(item.id),
    );
    const before = Math.max(
      0,
      ...others.filter((item) => clipEnd(item) <= clip.start + EPSILON).map(clipEnd),
    );
    const after = Math.min(
      Infinity,
      ...others.filter((item) => item.start >= clipEnd(clip) - EPSILON).map((item) => item.start),
    );
    low = Math.max(low, before - clip.start);
    high = Math.min(high, after - clipEnd(clip));
  }
  const applied = moving.size === 0 ? 0 : Math.min(high, Math.max(low, delta));
  if (applied === 0) return { timeline, delta: 0 };
  return {
    timeline: {
      ...timeline,
      clips: timeline.clips.map((clip) =>
        moving.has(clip.id) ? { ...clip, start: clip.start + applied } : clip,
      ),
    },
    delta: applied,
  };
}

/**
 * Deletes clips and closes the gaps they leave on their own tracks: each later clip on the same
 * track moves back by the length of every deleted clip before it. Other tracks stay.
 */
export function rippleDelete(timeline: Timeline, ids: readonly string[]): Timeline {
  const gone = timeline.clips.filter((clip) => ids.includes(clip.id));
  return {
    ...timeline,
    clips: timeline.clips
      .filter((clip) => !ids.includes(clip.id))
      .map((clip) => {
        const closed = gone
          .filter((item) => item.track === clip.track && item.start < clip.start)
          .reduce((sum, item) => sum + item.duration, 0);
        return closed === 0 ? clip : { ...clip, start: clip.start - closed };
      }),
  };
}

/** A copied clip, and how long after the earliest copied clip it starts. */
export interface Copied {
  clip: Clip;
  offset: number;
}

/** Copies clips, keeping how far apart they start. */
export function copyClips(timeline: Timeline, ids: readonly string[]): Copied[] {
  const clips = timeline.clips
    .filter((clip) => ids.includes(clip.id))
    .sort((a, b) => a.start - b.start);
  const first = clips[0]?.start ?? 0;
  return clips.map((clip) => ({ clip: structuredClone(clip), offset: clip.start - first }));
}

/**
 * Pastes copied clips from `at`, each on its own track at its offset, moved on to the first
 * free room when that time is taken. Returns the new clips' ids.
 */
export function pasteClips(
  timeline: Timeline,
  copied: readonly Copied[],
  at: number,
  newId: () => string,
): { timeline: Timeline; ids: string[] } {
  let next = timeline;
  const ids: string[] = [];
  for (const { clip, offset } of copied) {
    const id = newId();
    const start = freeSlot(next, clip.track, at + offset, clip.duration);
    next = { ...next, clips: [...next.clips, { ...clip, id, start }] };
    ids.push(id);
  }
  return { timeline: next, ids };
}

/** Which tracks a clip may move to: sound between voiceover and music, video over or under. */
export function canMoveTo(clip: Clip, track: TrackId): boolean {
  if (clip.track === track) return false;
  if (isMediaClip(clip)) {
    if (clip.track === 'voice' || clip.track === 'music')
      return track === 'voice' || track === 'music';
    return track === 'text';
  }
  if (isOverlayClip(clip)) return clip.overlay === 'video' && track === 'video';
  return false;
}

/** The size and place a shot takes when it is laid over the video. */
const OVER = { x: 0.5, y: 0.5, scale: 0.4 };

/**
 * Moves a clip to another track that can hold it, into the first free room from `start`.
 * Null when the track cannot hold it.
 */
export function moveToTrack(
  timeline: Timeline,
  id: string,
  track: TrackId,
  start: number,
): Timeline | null {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined || !canMoveTo(clip, track)) return null;
  const rest = { ...timeline, clips: timeline.clips.filter((item) => item.id !== id) };
  const at = freeSlot(rest, track, Math.max(0, start), clip.duration);
  let moved: Clip;
  if (isMediaClip(clip) && track === 'text') {
    const over: OverlayClip = {
      id,
      track: 'text',
      overlay: 'video',
      assetId: clip.assetId,
      start: at,
      duration: clip.duration,
      in: clip.in,
      opacity: clip.opacity,
      ...OVER,
    };
    moved = over;
  } else if (isOverlayClip(clip)) {
    const shot: MediaClip = {
      id,
      track: 'video',
      assetId: clip.assetId,
      start: at,
      duration: clip.duration,
      in: clip.in,
      speed: 1,
      volume: 100,
      opacity: clip.opacity,
      fadeIn: 0,
      fadeOut: 0,
    };
    moved = shot;
  } else {
    moved = { ...(clip as MediaClip), track: track as MediaClip['track'], start: at };
  }
  return { ...rest, clips: [...rest.clips, moved] };
}

type Field =
  | { kind: 'number'; min: number; max: number }
  | { kind: 'text' }
  | { kind: 'color' }
  | { kind: 'choice'; options: readonly string[] };

const percent: Field = { kind: 'number', min: 0, max: 100 };
const share: Field = { kind: 'number', min: 0, max: 1 };

/** The fields each kind of clip has, and what they take. */
const FIELDS: Record<'text' | 'media' | 'overlay' | 'blank', Record<string, Field>> = {
  text: {
    text: { kind: 'text' },
    font: { kind: 'text' },
    weight: { kind: 'number', min: 100, max: 900 },
    size: { kind: 'number', min: 8, max: 200 },
    color: { kind: 'color' },
    x: share,
    y: share,
    style: { kind: 'choice', options: ['title', 'lower', 'plain', 'quote'] },
    animation: { kind: 'choice', options: ['none', 'fade', 'rise'] },
  },
  media: {
    speed: { kind: 'number', min: 0.25, max: 4 },
    volume: percent,
    opacity: percent,
    fadeIn: { kind: 'number', min: 0, max: 10 },
    fadeOut: { kind: 'number', min: 0, max: 10 },
  },
  overlay: {
    x: share,
    y: share,
    scale: { kind: 'number', min: 0.05, max: 1 },
    opacity: percent,
    color: { kind: 'color' },
  },
  blank: { color: { kind: 'color' } },
};

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Sets one field of a clip. Numbers are kept within their range; anything else the clip cannot
 * take is refused with a message that says what it takes.
 */
export function setClipField(
  timeline: Timeline,
  id: string,
  field: string,
  value: unknown,
): Timeline {
  const clip = timeline.clips.find((item) => item.id === id);
  if (clip === undefined) throw new Error(`No clip "${id}" on the timeline.`);
  const kind =
    'font' in clip
      ? 'text'
      : isMediaClip(clip)
        ? 'media'
        : isOverlayClip(clip)
          ? 'overlay'
          : 'blank';
  const fields = FIELDS[kind];
  const rule = fields[field];
  const name = 'text' in clip ? clip.text : clip.id;
  if (rule === undefined) {
    throw new Error(`"${name}" has no ${field}. It has: ${Object.keys(fields).join(', ')}.`);
  }
  if (field === 'color' && isOverlayClip(clip) && clip.overlay !== 'element') {
    throw new Error('Only a shape has a colour.');
  }
  let next: unknown;
  if (rule.kind === 'number') {
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error(`${field} takes a number.`);
    next = Math.min(rule.max, Math.max(rule.min, number));
  } else if (rule.kind === 'color') {
    if (typeof value !== 'string' || !HEX.test(value)) {
      throw new Error(`${field} takes a colour like #ffffff.`);
    }
    next = value.toLowerCase();
  } else if (rule.kind === 'choice') {
    if (typeof value !== 'string' || !rule.options.includes(value)) {
      throw new Error(`${field} takes one of: ${rule.options.join(', ')}.`);
    }
    next = value;
  } else {
    if (typeof value !== 'string' || value.trim() === '')
      throw new Error(`${field} takes some text.`);
    next = value;
  }
  return {
    ...timeline,
    clips: timeline.clips.map((item) =>
      item.id === id ? ({ ...item, [field]: next } as Clip) : item,
    ),
  };
}

/** How many clips on the timeline use a file from the media. */
export const clipsUsing = (timeline: Timeline, assetId: string): number =>
  timeline.clips.filter((clip) => 'assetId' in clip && clip.assetId === assetId).length;

/** Takes out every clip that uses a file, as when the file leaves the media. */
export const removeClipsUsing = (timeline: Timeline, assetId: string): Timeline => ({
  ...timeline,
  clips: timeline.clips.filter((clip) => !('assetId' in clip && clip.assetId === assetId)),
});

/** Changes the text of a caption line. Null when it is the same, or the line is not there. */
export function editCue(timeline: Timeline, id: string, text: string): Timeline | null {
  const cue = timeline.cues.find((item) => item.id === id);
  if (cue === undefined || cue.text === text) return null;
  return {
    ...timeline,
    cues: timeline.cues.map((item) => (item.id === id ? { ...item, text } : item)),
  };
}

/** How long a clip from the media starts out: a shot, a piece of audio, or something laid over. */
const FIRST_LENGTH = { shot: 6, sound: 20, over: 3 };

/**
 * Adds a file from the media at the first free time from `at`: footage, a voiceover or music on
 * its own track (`'track'`), or a photo, an element or footage over the video (`'overlay'`).
 */
export function addMedia(
  timeline: Timeline,
  asset: MediaAsset,
  where: 'track' | 'overlay',
  at: number,
  id: string,
): { timeline: Timeline; id: string } {
  const length = asset.length ?? Infinity;
  let added: Clip;
  if (where === 'overlay' || asset.kind === 'photo' || asset.kind === 'element') {
    const duration = Math.min(length, FIRST_LENGTH.over);
    added = {
      id,
      track: 'text',
      overlay: asset.kind === 'video' ? 'video' : asset.kind === 'photo' ? 'photo' : 'element',
      assetId: asset.id,
      start: freeSlot(timeline, 'text', at, duration),
      duration,
      in: 0,
      x: 0.5,
      y: 0.5,
      scale: asset.kind === 'element' ? 0.2 : 0.4,
      opacity: 100,
      // A shape starts in the design's primary text colour; the person can change it.
      ...(asset.kind === 'element' ? { color: tokens.color.textPrimary } : {}),
    };
  } else {
    const track = asset.kind === 'video' ? 'video' : asset.kind === 'voice' ? 'voice' : 'music';
    const duration = Math.min(length, track === 'video' ? FIRST_LENGTH.shot : FIRST_LENGTH.sound);
    added = {
      id,
      track,
      assetId: asset.id,
      start: freeSlot(timeline, track, at, duration),
      duration,
      in: 0,
      speed: 1,
      volume: track === 'music' ? 70 : 100,
      opacity: 100,
      fadeIn: 0,
      fadeOut: 0,
    };
  }
  return { timeline: { ...timeline, clips: [...timeline.clips, added] }, id };
}

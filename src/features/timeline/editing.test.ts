import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import type { Clip, MediaClip, OverlayClip, Timeline } from '@/data';
import {
  addMedia,
  canMoveTo,
  clipsUsing,
  clipsInBox,
  copyClips,
  editCue,
  moveClips,
  moveToTrack,
  pasteClips,
  removeClipsUsing,
  rippleDelete,
  setClipField,
  toggleSelected,
} from './editing';
import { removeClip } from './timeline';

const seed = createVideoSeed();
const timeline = (): Timeline => structuredClone(seed.timeline);
const clip = (tl: Timeline, id: string): Clip => {
  const found = tl.clips.find((item) => item.id === id);
  if (found === undefined) throw new Error(`no clip ${id}`);
  return found;
};
const ORDER = seed.tracks.map((track) => track.id);
let counter = 0;
const newId = () => `n${(counter += 1)}`;

describe('choosing several clips', () => {
  it('adds a clip that is not chosen and takes away one that is', () => {
    expect(toggleSelected(['v1'], 'v2')).toEqual(['v1', 'v2']);
    expect(toggleSelected(['v1', 'v2'], 'v1')).toEqual(['v2']);
  });

  it('chooses every clip a box touches, across the tracks it spans', () => {
    // 5s to 10s, from Overlays down to Video.
    const ids = clipsInBox(timeline(), ORDER, { from: 5, to: 10, top: 0, bottom: 1 });
    expect(ids.sort()).toEqual(['v1', 'v2', 'x2']);
  });

  it('chooses nothing on a track the box does not reach', () => {
    expect(clipsInBox(timeline(), ORDER, { from: 0, to: 30, top: 3, bottom: 3 })).toEqual(['m1']);
  });

  it('reads a box drawn right to left or bottom to top the same', () => {
    expect(clipsInBox(timeline(), ORDER, { from: 10, to: 5, top: 1, bottom: 0 }).sort()).toEqual([
      'v1',
      'v2',
      'x2',
    ]);
  });
});

describe('moving several clips together', () => {
  it('moves them all by the same time, keeping their spacing', () => {
    const tl = removeClip(timeline(), 'v4')!;
    const { timeline: next, delta } = moveClips(tl, ['v3', 'o1'], 2);
    expect(delta).toBe(2);
    expect(clip(next, 'v3').start).toBe(17);
    expect(clip(next, 'o1').start).toBe(4);
  });

  it('stops all of them when any would run into a clip that is not moving', () => {
    // v2 can go back no further than v1's end at 8; v3 is moving with it.
    const { delta } = moveClips(timeline(), ['v2', 'v3'], -3);
    expect(delta).toBe(0);
    const { delta: later } = moveClips(removeClip(timeline(), 'v4')!, ['v2', 'v3'], 20);
    expect(later).toBe(20);
  });

  it('never moves before the start', () => {
    expect(moveClips(timeline(), ['o1'], -5).delta).toBe(-2);
  });

  it('leaves the clips on locked tracks where they are', () => {
    const tl = timeline();
    tl.tracks.voice.locked = true;
    const { timeline: next } = moveClips(removeClip(tl, 'v4')!, ['v3', 'o1'], 1);
    expect(clip(next, 'o1').start).toBe(2);
    expect(clip(next, 'v3').start).toBe(16);
  });
});

describe('ripple delete', () => {
  it('deletes the clip and pulls the later clips on its track back by its length', () => {
    const next = rippleDelete(timeline(), ['v2']);
    expect(next.clips.map((item) => item.id)).not.toContain('v2');
    expect(clip(next, 'v3').start).toBe(8);
    expect(clip(next, 'v4').start).toBe(17);
  });

  it('leaves the other tracks alone', () => {
    const next = rippleDelete(timeline(), ['v2']);
    expect(clip(next, 'x2').start).toBe(4);
    expect(clip(next, 'm1').start).toBe(0);
  });

  it('closes every gap when several clips go', () => {
    const next = rippleDelete(timeline(), ['v1', 'v3']);
    expect(clip(next, 'v2').start).toBe(0);
    expect(clip(next, 'v4').start).toBe(7);
  });
});

describe('copy and paste', () => {
  it('copies clips with their spacing, from the earliest', () => {
    const copied = copyClips(timeline(), ['x2', 'v2']);
    expect(copied.map((item) => [item.clip.id, item.offset])).toEqual([
      ['x2', 0],
      ['v2', 4],
    ]);
  });

  it('pastes them at the playhead on their own tracks, in free room, with new ids', () => {
    const copied = copyClips(timeline(), ['x2']);
    const { timeline: next, ids } = pasteClips(timeline(), copied, 13, newId);
    expect(ids).toHaveLength(1);
    expect(clip(next, ids[0]!)).toMatchObject({ track: 'text', start: 13, duration: 8 });
  });

  it('moves a pasted clip on to the first free room when the playhead is taken', () => {
    const copied = copyClips(timeline(), ['v4']);
    const { timeline: next, ids } = pasteClips(timeline(), copied, 3, newId);
    expect(clip(next, ids[0]!).start).toBe(30);
  });
});

describe('moving a clip to another track', () => {
  it('takes voiceover to music and back', () => {
    expect(canMoveTo(clip(timeline(), 'o1'), 'music')).toBe(true);
    const next = moveToTrack(timeline(), 'o1', 'music', 31)!;
    expect(clip(next, 'o1')).toMatchObject({ track: 'music', start: 31 });
  });

  it('takes a video shot over the video, and back', () => {
    const tl = timeline();
    expect(canMoveTo(clip(tl, 'v1'), 'text')).toBe(true);
    const over = moveToTrack(tl, 'v1', 'text', 13)!;
    const moved = clip(over, 'v1') as OverlayClip;
    expect(moved).toMatchObject({ track: 'text', overlay: 'video', start: 13, assetId: 'a1' });
    const back = moveToTrack(over, 'v1', 'video', 30)!;
    expect(clip(back, 'v1') as MediaClip).toMatchObject({ track: 'video', start: 30, speed: 1 });
  });

  it('refuses a track that cannot hold the clip', () => {
    const tl = timeline();
    expect(canMoveTo(clip(tl, 'x1'), 'video')).toBe(false);
    expect(canMoveTo(clip(tl, 'm1'), 'video')).toBe(false);
    expect(moveToTrack(tl, 'x1', 'video', 0)).toBeNull();
  });

  it('lands in the first free room at the time it is dropped', () => {
    const next = moveToTrack(timeline(), 'o1', 'music', 5)!;
    expect(clip(next, 'o1').start).toBe(30);
  });
});

describe('setting a field of a clip', () => {
  it("sets a title's size, colour and style", () => {
    let tl = setClipField(timeline(), 'x1', 'size', 96);
    tl = setClipField(tl, 'x1', 'color', '#ffcc00');
    tl = setClipField(tl, 'x1', 'style', 'quote');
    expect(clip(tl, 'x1')).toMatchObject({ size: 96, color: '#ffcc00', style: 'quote' });
  });

  it('keeps numbers within their range', () => {
    expect(clip(setClipField(timeline(), 'm1', 'volume', 140), 'm1')).toMatchObject({
      volume: 100,
    });
    expect(clip(setClipField(timeline(), 'x1', 'x', -1), 'x1')).toMatchObject({ x: 0 });
  });

  it('refuses a field the clip does not have, or a value it cannot take', () => {
    expect(() => setClipField(timeline(), 'm1', 'size', 20)).toThrow(
      /has no size. It has: speed, volume/,
    );
    expect(() => setClipField(timeline(), 'x1', 'style', 'loud')).toThrow(
      /title, lower, plain, quote/,
    );
    expect(() => setClipField(timeline(), 'x1', 'color', 'red')).toThrow(/#/);
    expect(() => setClipField(timeline(), 'x1', 'text', '  ')).toThrow();
  });
});

describe('the colour of a shape', () => {
  const withShape = (): Timeline => {
    const shape = seed.assets.find((asset) => asset.id === 'e2');
    const photo = seed.assets.find((asset) => asset.id === 'p1');
    if (shape === undefined || photo === undefined) throw new Error('no shape or photo');
    const one = addMedia(timeline(), shape, 'overlay', 14, 's1').timeline;
    return addMedia(one, photo, 'overlay', 20, 'p9').timeline;
  };

  it('starts white, and takes a colour', () => {
    const tl = withShape();
    expect(clip(tl, 's1')).toMatchObject({ overlay: 'element', color: '#ffffff' });
    expect(clip(setClipField(tl, 's1', 'color', '#FF8800'), 's1')).toMatchObject({
      color: '#ff8800',
    });
  });

  it('is only for shapes: a photo has no colour', () => {
    expect(clip(withShape(), 'p9')).not.toHaveProperty('color');
    expect(() => setClipField(withShape(), 'p9', 'color', '#ff8800')).toThrow('Only a shape');
  });
});

describe('the clips that use a file', () => {
  it('counts them, and takes them all out', () => {
    expect(clipsUsing(timeline(), 'a1')).toBe(1);
    expect(clipsUsing(timeline(), 'a5')).toBe(0);
    const next = removeClipsUsing(timeline(), 'a1');
    expect(next.clips.some((item) => 'assetId' in item && item.assetId === 'a1')).toBe(false);
    expect(next.clips).toHaveLength(timeline().clips.length - 1);
  });
});

describe('captions', () => {
  it('edits the text of a line', () => {
    const tl = { ...timeline(), cues: [{ id: 'q1', start: 2, end: 4, text: 'Hello' }] };
    expect(editCue(tl, 'q1', 'Hi there')!.cues[0]?.text).toBe('Hi there');
    expect(editCue(tl, 'q1', 'Hello')).toBeNull();
    expect(editCue(tl, 'nope', 'x')).toBeNull();
  });
});

describe('adding from the media', () => {
  const asset = (id: string) => seed.assets.find((item) => item.id === id)!;

  it('puts footage on the video track, at most 6 seconds of it, in free room', () => {
    const { timeline: next, id } = addMedia(timeline(), asset('a5'), 'track', 3, 'n-a');
    expect(clip(next, id)).toMatchObject({ track: 'video', start: 30, duration: 6, assetId: 'a5' });
  });

  it('puts music on the music track, at most 20 seconds of it', () => {
    const { timeline: next, id } = addMedia(timeline(), asset('a9'), 'track', 31, 'n-b');
    expect(clip(next, id)).toMatchObject({ track: 'music', start: 31, duration: 20, volume: 70 });
  });

  it('lays a photo, an element or footage over the video for 3 seconds', () => {
    const photo = addMedia(timeline(), asset('p1'), 'overlay', 13, 'n-c');
    expect(clip(photo.timeline, photo.id)).toMatchObject({
      track: 'text',
      overlay: 'photo',
      start: 13,
      duration: 3,
    });
    const shot = addMedia(timeline(), asset('a2'), 'overlay', 13, 'n-d');
    expect(clip(shot.timeline, shot.id)).toMatchObject({ overlay: 'video', duration: 3 });
  });
});

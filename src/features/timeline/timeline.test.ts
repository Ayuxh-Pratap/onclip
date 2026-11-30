import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import type { MediaClip, Timeline } from '@/data';
import {
  activeAt,
  emptyTimeline,
  addBlank,
  addTitle,
  setTextStyle,
  clipEnd,
  clipName,
  clipsOn,
  dragClip,
  duplicateClip,
  fitZoom,
  formatShort,
  formatTimecode,
  freeSlot,
  removeClip,
  rulerTicks,
  scrollAfterZoom,
  snapPoints,
  splitClip,
  stepZoom,
  timelineLength,
  wheelZoom,
} from './timeline';

const seed = createVideoSeed();
const timeline = (): Timeline => structuredClone(seed.timeline);
const clip = (tl: Timeline, id: string) => {
  const found = tl.clips.find((item) => item.id === id);
  if (found === undefined) throw new Error(`no clip ${id}`);
  return found;
};

describe('times', () => {
  it('formats a timecode to the hundredth', () => {
    expect(formatTimecode(7)).toBe('00:07.00');
    expect(formatTimecode(65.5)).toBe('01:05.50');
    expect(formatTimecode(0.999)).toBe('00:00.99');
  });

  it('formats a short time as minutes and seconds', () => {
    expect(formatShort(0)).toBe('0:00');
    expect(formatShort(7.9)).toBe('0:07');
    expect(formatShort(75)).toBe('1:15');
  });
});

describe('reading a timeline', () => {
  it('ends a clip at its start plus its duration', () => {
    expect(clipEnd(clip(timeline(), 'v2'))).toBe(15);
  });

  it('is at least 30 seconds long, and longer when a clip runs past', () => {
    expect(timelineLength(timeline())).toBe(30);
    const tl = timeline();
    clip(tl, 'm1').duration = 41;
    expect(timelineLength(tl)).toBe(41);
    expect(timelineLength(emptyTimeline())).toBe(30);
  });

  it('counts captions toward the length', () => {
    expect(
      timelineLength({ ...timeline(), cues: [{ id: 'q', start: 30, end: 33, text: '' }] }),
    ).toBe(33);
  });

  it('lists a track in order of start', () => {
    const tl = timeline();
    tl.clips.reverse();
    expect(clipsOn(tl, 'video').map((item) => item.id)).toEqual(['v1', 'v2', 'v3', 'v4']);
  });

  it('finds what plays at a time, start included and end excluded', () => {
    expect(activeAt(timeline(), 'video', 8).map((item) => item.id)).toEqual(['v2']);
    expect(activeAt(timeline(), 'text', 3.7)).toEqual([]);
  });

  it('names a title by its text and media by its file', () => {
    const tl = timeline();
    expect(clipName(clip(tl, 'x1'), seed.assets)).toBe('Sunday Sauce');
    expect(clipName(clip(tl, 'v3'), seed.assets)).toBe('Plating.mp4');
  });
});

describe('free slot', () => {
  it('starts at the time asked when it is free', () => {
    expect(freeSlot(timeline(), 'text', 13, 3)).toBe(13);
  });

  it('moves past every clip it would overlap', () => {
    expect(freeSlot(timeline(), 'text', 1, 3)).toBe(12);
    expect(freeSlot(timeline(), 'video', 2, 6)).toBe(30);
  });
});

describe('split', () => {
  it('cuts a clip in two at the time, keeping the left part and selecting a new right part', () => {
    const next = splitClip(timeline(), 'v1', 3, 'c1');
    expect(next).not.toBeNull();
    const left = clip(next!, 'v1') as MediaClip;
    const right = clip(next!, 'c1') as MediaClip;
    expect([left.start, left.duration, left.in]).toEqual([0, 3, 1]);
    expect([right.start, right.duration, right.in]).toEqual([3, 5, 4]);
    expect(right.assetId).toBe('a1');
  });

  it('moves the source point by the speed', () => {
    const tl = timeline();
    (clip(tl, 'v1') as MediaClip).speed = 2;
    expect((clip(splitClip(tl, 'v1', 3, 'c1')!, 'c1') as MediaClip).in).toBe(7);
  });

  it('refuses a cut at, or within a twentieth of a second of, either edge', () => {
    expect(splitClip(timeline(), 'v1', 0, 'c1')).toBeNull();
    expect(splitClip(timeline(), 'v1', 7.97, 'c1')).toBeNull();
    expect(splitClip(timeline(), 'v1', 9, 'c1')).toBeNull();
    expect(splitClip(timeline(), 'missing', 3, 'c1')).toBeNull();
  });

  it('leaves the timeline it was given alone', () => {
    const tl = timeline();
    splitClip(tl, 'v1', 3, 'c1');
    expect(tl).toEqual(seed.timeline);
  });
});

describe('duplicate and remove', () => {
  it('puts a copy in the first free slot after the clip', () => {
    const next = duplicateClip(timeline(), 'x1', 'c2')!;
    expect(clip(next, 'c2')).toMatchObject({ text: 'Sunday Sauce', start: 12, duration: 3.4 });
  });

  it('removes a clip', () => {
    const next = removeClip(timeline(), 'v2')!;
    expect(next.clips.some((item) => item.id === 'v2')).toBe(false);
    expect(removeClip(timeline(), 'missing')).toBeNull();
  });
});

describe('add a title', () => {
  it('adds a three-second title from a preset at the first free time from the playhead', () => {
    const next = addTitle(timeline(), 'title', 1, 'x9');
    expect(clip(next, 'x9')).toMatchObject({
      track: 'text',
      text: 'New title',
      start: 12,
      duration: 3,
      size: 72,
      weight: 700,
      style: 'title',
    });
  });

  it('takes its text when given', () => {
    expect(clip(addTitle(timeline(), 'lower', 20, 'x9', 'Chef'), 'x9')).toMatchObject({
      text: 'Chef',
      start: 20,
      style: 'lower',
    });
  });

  it('gives a text the look of another style, keeping its words, font and colour', () => {
    const next = setTextStyle(timeline(), 'x1', 'lower');
    expect(clip(next, 'x1')).toMatchObject({
      text: 'Sunday Sauce',
      font: 'Inter',
      style: 'lower',
      size: 30,
      weight: 600,
      x: 0.28,
      y: 0.83,
    });
    expect(() => setTextStyle(timeline(), 'v1', 'title')).toThrow('"v1" is not a text.');
  });
});

describe('dragging a clip', () => {
  const tl = timeline();
  const base = { timeline: tl, points: [] as number[], snapDistance: 0, assets: seed.assets };

  it('moves between its neighbours on the same track', () => {
    expect(dragClip({ ...base, id: 'v2', mode: 'move', delta: 3 })).toMatchObject({
      start: 8,
      duration: 7,
    });
    const free = removeClip(tl, 'v3')!;
    expect(dragClip({ ...base, timeline: free, id: 'v2', mode: 'move', delta: 3 }).start).toBe(11);
    expect(dragClip({ ...base, timeline: free, id: 'v2', mode: 'move', delta: 30 }).start).toBe(17);
  });

  it('snaps either edge to a point within the distance and says where', () => {
    const free = removeClip(tl, 'v3')!;
    const moved = dragClip({
      ...base,
      timeline: free,
      id: 'v2',
      mode: 'move',
      delta: 1.9,
      points: [10],
      snapDistance: 0.25,
    });
    expect(moved).toMatchObject({ start: 10, snappedTo: 10 });
    const byEnd = dragClip({
      ...base,
      timeline: free,
      id: 'v2',
      mode: 'move',
      delta: 2.9,
      points: [18],
      snapDistance: 0.25,
    });
    expect(byEnd).toMatchObject({ start: 11, snappedTo: 18 });
  });

  it('trims the end up to the next clip and the end of the file', () => {
    expect(dragClip({ ...base, id: 'v4', mode: 'end', delta: 10 }).duration).toBe(10);
    expect(dragClip({ ...base, id: 'v2', mode: 'end', delta: 5 }).duration).toBe(7);
    expect(dragClip({ ...base, id: 'v2', mode: 'end', delta: -50 }).duration).toBe(0.2);
  });

  it('trims the start, moving the source point with it', () => {
    const trimmed = dragClip({ ...base, id: 'v3', mode: 'start', delta: 2 });
    expect(trimmed).toMatchObject({ start: 17, duration: 7, in: 4 });
    // It cannot open past the start of the file, nor into the clip before.
    expect(dragClip({ ...base, id: 'v3', mode: 'start', delta: -5 })).toMatchObject({
      start: 15,
      in: 2,
    });
  });

  it('collects the snap points: zero, the playhead, and every other edge', () => {
    const points = snapPoints(timeline(), 'v2', 7);
    expect(points).toContain(0);
    expect(points).toContain(7);
    expect(points).toContain(24);
    expect(points).not.toContain(15.000001);
  });
});

describe('zoom and the ruler', () => {
  it('steps by 1.25 within 8 to 140 pixels a second', () => {
    expect(stepZoom(30, 1)).toBe(38);
    expect(stepZoom(30, -1)).toBe(24);
    expect(stepZoom(139, 1)).toBe(140);
    expect(stepZoom(9, -1)).toBe(8);
  });

  it('fits the length into a width', () => {
    expect(fitZoom(900, 30)).toBe(30);
    expect(fitZoom(10_000, 30)).toBe(140);
  });

  it('marks a major tick every 2 seconds at 30 pixels a second, with minor ticks between', () => {
    const ticks = rulerTicks(10, 30);
    expect(ticks.slice(0, 4)).toEqual([
      { time: 0, major: true },
      { time: 1, major: false },
      { time: 2, major: true },
      { time: 3, major: false },
    ]);
  });

  it('spaces the ticks out as the zoom drops', () => {
    expect(rulerTicks(30, 10).filter((tick) => tick.major)[1]?.time).toBe(10);
    expect(rulerTicks(30, 100).filter((tick) => tick.major)[1]?.time).toBe(1);
  });
});

describe('zooming with the wheel', () => {
  it('keeps the moment under the pointer where it is', () => {
    // 10s is under the pointer, 100px into the view, at 30px a second.
    expect(scrollAfterZoom({ scrollLeft: 200, pointer: 100, from: 30, to: 60 })).toBe(500);
    expect(scrollAfterZoom({ scrollLeft: 200, pointer: 100, from: 30, to: 15 })).toBe(50);
  });

  it('never scrolls before the start', () => {
    expect(scrollAfterZoom({ scrollLeft: 0, pointer: 100, from: 30, to: 15 })).toBe(0);
  });

  it('zooms in when the wheel turns away and out when it turns back, in proportion', () => {
    expect(wheelZoom(30, -100)).toBeGreaterThan(30);
    expect(wheelZoom(30, 100)).toBeLessThan(30);
    expect(wheelZoom(30, -4)).toBeLessThan(wheelZoom(30, -100));
    expect(wheelZoom(139, -1000)).toBe(140);
    expect(wheelZoom(9, 1000)).toBe(8);
  });
});

describe('a blank clip', () => {
  it('is added on the video track at the first free time from the playhead, at the length asked', () => {
    const next = addBlank(timeline(), 2, 5, 'b1');
    const blank = clip(next, 'b1');
    expect(blank).toMatchObject({ track: 'video', blank: true, start: 30, duration: 5 });
    expect(clipName(blank, seed.assets)).toBe('Blank');
  });

  it('splits, and trims as long as it likes, with no file to run out of', () => {
    const tl = addBlank(removeClip(timeline(), 'v4')!, 24, 5, 'b1');
    const split = splitClip(tl, 'b1', 26, 'b2')!;
    expect(clip(split, 'b2')).toMatchObject({ start: 26, duration: 3, blank: true });
    const longer = dragClip({
      timeline: tl,
      assets: seed.assets,
      id: 'b1',
      mode: 'end',
      delta: 60,
      points: [],
      snapDistance: 0,
    });
    expect(longer.duration).toBe(65);
  });
});

import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import {
  IMPORT_SAMPLE,
  cueAt,
  importDone,
  importProgress,
  mediaFor,
  shapesIn,
  trackRows,
} from './panel';

describe('a simulated import', () => {
  it('imports two sample files, the second a little after the first', () => {
    expect(IMPORT_SAMPLE.map((file) => file.name)).toEqual([
      'Market walk.mp4',
      'Hands knead dough.mp4',
    ]);
    expect(importProgress(0, 0)).toBe(0);
    expect(importProgress(1200, 0)).toBeGreaterThan(importProgress(1200, 1));
    expect(importProgress(400, 1)).toBe(0);
  });

  it('reaches a whole 100 and stays there', () => {
    expect(importProgress(5000, 0)).toBe(100);
    expect(importProgress(5000, 1)).toBe(100);
    expect(Number.isInteger(importProgress(1000, 0))).toBe(true);
    expect(importDone([100, 100])).toBe(true);
    expect(importDone([100, 99])).toBe(false);
  });
});

describe("a track's rows", () => {
  it("lists a track's clips by time, named as on the timeline", () => {
    const video = createVideoSeed();
    expect(trackRows(video.timeline, 'text', video.assets)).toEqual([
      { id: 'x1', name: 'Sunday Sauce', start: 0.3, kind: 'text' },
      { id: 'x2', name: 'Lina Moreau · Episode 4', start: 4, kind: 'text' },
    ]);
    expect(trackRows(video.timeline, 'video', video.assets).map((row) => row.id)).toEqual([
      'v1',
      'v2',
      'v3',
      'v4',
    ]);
  });

  it('says what each row is, so its icon can show it', () => {
    const video = createVideoSeed();
    const timeline = {
      ...video.timeline,
      clips: [
        ...video.timeline.clips,
        {
          id: 'b1',
          track: 'video' as const,
          blank: true as const,
          start: 40,
          duration: 2,
          color: '#000000',
        },
        {
          id: 'o9',
          track: 'text' as const,
          overlay: 'photo' as const,
          assetId: 'p1',
          in: 0,
          start: 20,
          duration: 3,
          x: 0.5,
          y: 0.5,
          scale: 0.4,
          opacity: 100,
        },
        {
          id: 'o8',
          track: 'text' as const,
          overlay: 'video' as const,
          assetId: 'a5',
          in: 0,
          start: 24,
          duration: 3,
          x: 0.5,
          y: 0.5,
          scale: 0.4,
          opacity: 100,
        },
        {
          id: 'o7',
          track: 'text' as const,
          overlay: 'element' as const,
          assetId: 'e2',
          in: 0,
          start: 28,
          duration: 3,
          x: 0.5,
          y: 0.5,
          scale: 0.4,
          opacity: 100,
        },
      ],
    };
    const kinds = (track: Parameters<typeof trackRows>[1]) =>
      trackRows(timeline, track, video.assets).map((row) => row.kind);
    expect(kinds('text')).toEqual(['text', 'text', 'photo', 'video', 'shape']);
    expect(kinds('video')).toEqual(['video', 'video', 'video', 'video', 'blank']);
    expect(kinds('voice')).toEqual(['voice']);
    expect(kinds('music')).toEqual(['music']);
  });
});

describe('what each view offers from the media', () => {
  it('gives the video view footage, the audio views their kind, and Overlays photos and footage', () => {
    const { assets } = createVideoSeed();
    const kinds = (view: Parameters<typeof mediaFor>[1]) =>
      [...new Set(mediaFor(assets, view).map((asset) => asset.kind))].sort();
    expect(kinds('video')).toEqual(['video']);
    expect(kinds('voice')).toEqual(['voice']);
    expect(kinds('music')).toEqual(['music']);
    expect(kinds('text')).toEqual(['photo', 'video']);
  });

  it('offers the shapes apart from the media', () => {
    expect(shapesIn(createVideoSeed().assets).map((asset) => asset.name)).toEqual([
      'Rectangle',
      'Circle',
      'Arrow',
      'Line',
    ]);
  });
});

describe('the caption under the playhead', () => {
  it('is the line whose time holds it, or none', () => {
    const cues = [
      { id: 'q1', start: 1, end: 3, text: 'One' },
      { id: 'q2', start: 3, end: 5, text: 'Two' },
    ];
    expect(cueAt(cues, 3)?.id).toBe('q2');
    expect(cueAt(cues, 0.5)).toBeUndefined();
  });
});

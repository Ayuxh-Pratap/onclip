import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import type { TextClip } from '@/data';
import {
  captionLayout,
  fitFrame,
  RESOLUTION,
  titleBoxPadding,
  titleEntrance,
  titleFontSize,
} from './frame';

const title = createVideoSeed().timeline.clips.find((clip) => clip.id === 'x1') as TextClip;

describe('the frame', () => {
  it('names each ratio by its pixels', () => {
    expect(RESOLUTION['16:9']).toEqual({ width: 1920, height: 1080, label: '1920 × 1080' });
    expect(RESOLUTION['9:16'].label).toBe('1080 × 1920');
    expect(RESOLUTION['1:1'].label).toBe('1080 × 1080');
  });

  it('fits the widest frame of its ratio into the space', () => {
    expect(fitFrame(800, 600, '16:9')).toEqual({ width: 800, height: 450 });
    expect(fitFrame(800, 300, '16:9')).toEqual({ width: 533.33, height: 300 });
    expect(fitFrame(800, 600, '9:16')).toEqual({ width: 337.5, height: 600 });
    expect(fitFrame(500, 600, '1:1')).toEqual({ width: 500, height: 500 });
  });

  it('never shrinks below a sliver', () => {
    expect(fitFrame(0, 0, '16:9')).toEqual({ width: 40, height: 24 });
  });
});

describe('a title', () => {
  it('scales its size from a 1080-pixel frame', () => {
    expect(titleFontSize(title, 540)).toBe(36);
    expect(titleFontSize(title, 1080)).toBe(72);
  });

  it('fades in over its first 0.4s and out over its last 0.3s', () => {
    expect(titleEntrance({ ...title, animation: 'fade' }, 0.3).opacity).toBe(0);
    expect(titleEntrance({ ...title, animation: 'fade' }, 0.5).opacity).toBeCloseTo(0.5);
    expect(titleEntrance({ ...title, animation: 'fade' }, 1.5).opacity).toBe(1);
    expect(titleEntrance({ ...title, animation: 'fade' }, 3.55).opacity).toBeCloseTo(0.5);
  });

  it('rises into place as it fades in', () => {
    expect(titleEntrance(title, 0.3).rise).toBeCloseTo(0.6);
    expect(titleEntrance(title, 0.7).rise).toBe(0);
    expect(titleEntrance({ ...title, animation: 'fade' }, 0.3).rise).toBe(0);
  });

  it('appears at once with no animation', () => {
    expect(titleEntrance({ ...title, animation: 'none' }, 0.3)).toEqual({ opacity: 1, rise: 0 });
  });
});

describe('boxes and captions', () => {
  it('pads a boxed title by half its size across and a little less down', () => {
    expect(titleBoxPadding(30)).toEqual({ x: 15, y: 5.4 });
  });

  it('sets captions near the bottom, at a size that follows the frame', () => {
    expect(captionLayout(540)).toMatchObject({ fontSize: 24.3, bottom: 43.2 });
  });
});

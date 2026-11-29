import { describe, expect, it } from 'vitest';
import { fitCamera, frameTitleVisible, restingInsets, unionBox, type Box } from './camera';

const grid: Box[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => ({
  x: (index % 4) * 1680,
  y: Math.floor(index / 4) * 1140,
  width: 1512,
  height: 982,
}));
const zoom = { min: 0.05, max: 0.9 };

describe('restingInsets', () => {
  it('adds the rail, the panels, the bars and the fit margin', () => {
    expect(restingInsets({ sidebar: 259, chat: 307 })).toEqual({
      left: 60 + 259 + 48,
      right: 307 + 48,
      top: 36 + 56 + 48,
      bottom: 48,
    });
  });
});

describe('unionBox', () => {
  it('covers every box', () => {
    expect(unionBox(grid)).toEqual({ x: 0, y: 0, width: 6552, height: 3262 });
  });

  it('is null with no boxes', () => {
    expect(unionBox([])).toBeNull();
  });
});

describe('fitCamera', () => {
  const padding = restingInsets({ sidebar: 259, chat: 307 });

  it('places the nine sample frames as the benchmark does at 1440x900', () => {
    const camera = fitCamera({
      boxes: grid,
      viewport: { width: 1440, height: 900 },
      zoom,
      padding,
    });
    expect(camera?.zoom).toBeCloseTo(0.109585, 5);
    expect(camera?.x).toBeCloseTo(367, 0);
    expect(camera?.y).toBeCloseTo(271.267, 1);
  });

  it('fits by height when the area is wide', () => {
    const camera = fitCamera({
      boxes: grid,
      viewport: { width: 4000, height: 900 },
      zoom,
      padding,
    });
    expect(camera?.zoom).toBeCloseTo((900 - 140 - 48) / 3262, 5);
  });

  it('never zooms in past the fit maximum', () => {
    const one: Box[] = [{ x: 0, y: 0, width: 100, height: 100 }];
    const camera = fitCamera({ boxes: one, viewport: { width: 1440, height: 900 }, zoom, padding });
    expect(camera?.zoom).toBe(0.9);
  });

  it('never zooms out past the minimum', () => {
    const huge: Box[] = [{ x: 0, y: 0, width: 1_000_000, height: 10 }];
    const camera = fitCamera({
      boxes: huge,
      viewport: { width: 1440, height: 900 },
      zoom,
      padding,
    });
    expect(camera?.zoom).toBe(0.05);
  });

  it('keeps the frames clear of the left panel when they cannot be centred', () => {
    const camera = fitCamera({
      boxes: grid,
      viewport: { width: 1440, height: 900 },
      zoom,
      padding,
    });
    expect(camera).not.toBeNull();
    if (camera) expect(camera.x).toBeGreaterThanOrEqual(padding.left - 0.5);
  });

  it('is null with nothing to place or nowhere to place it', () => {
    const viewport = { width: 100, height: 100 };
    expect(fitCamera({ boxes: [], viewport, zoom, padding })).toBeNull();
    expect(
      fitCamera({ boxes: grid, viewport: { width: 0, height: 100 }, zoom, padding }),
    ).toBeNull();
    const flat: Box[] = [{ x: 0, y: 0, width: 0, height: 10 }];
    expect(fitCamera({ boxes: flat, viewport, zoom, padding })).toBeNull();
  });
});

describe('frameTitleVisible', () => {
  it('shows a frame title from a zoom of 0.18', () => {
    expect(frameTitleVisible(0.1799)).toBe(false);
    expect(frameTitleVisible(0.18)).toBe(true);
    expect(frameTitleVisible(1)).toBe(true);
  });
});

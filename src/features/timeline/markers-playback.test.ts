import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import type { Timeline } from '@/data';
import {
  addMarker,
  moveMarker,
  nextMarker,
  previousMarker,
  removeMarker,
  renameMarker,
} from './markers';
import { nextRate } from './playback';

const timeline = (): Timeline => structuredClone(createVideoSeed().timeline);

describe('markers', () => {
  it('adds a marker at a time, named by its number', () => {
    const next = addMarker(timeline(), 4, 'mk1')!;
    expect(next.markers).toEqual([{ id: 'mk1', time: 4, label: 'Marker 1' }]);
  });

  it('adds none where one already is, within a frame', () => {
    const one = addMarker(timeline(), 4, 'mk1', 30)!;
    expect(addMarker(one, 4.01, 'mk2', 30)).toBeNull();
  });

  it('keeps markers in time order', () => {
    const next = addMarker(addMarker(timeline(), 9, 'a')!, 2, 'b')!;
    expect(next.markers.map((marker) => marker.time)).toEqual([2, 9]);
  });

  it('moves, names and removes a marker', () => {
    let next = addMarker(timeline(), 4, 'mk1')!;
    next = moveMarker(next, 'mk1', 6)!;
    expect(next.markers[0]?.time).toBe(6);
    expect(moveMarker(next, 'mk1', -3)!.markers[0]?.time).toBe(0);
    next = renameMarker(next, 'mk1', 'Chorus')!;
    expect(next.markers[0]?.label).toBe('Chorus');
    expect(removeMarker(next, 'mk1')!.markers).toEqual([]);
    expect(removeMarker(next, 'nope')).toBeNull();
  });

  it('finds the next and the previous marker from a time', () => {
    const tl = addMarker(addMarker(addMarker(timeline(), 2, 'a')!, 9, 'b')!, 20, 'c')!;
    expect(nextMarker(tl.markers, 9)?.id).toBe('c');
    expect(nextMarker(tl.markers, 20)).toBeUndefined();
    expect(previousMarker(tl.markers, 9)?.id).toBe('a');
    expect(previousMarker(tl.markers, 2)).toBeUndefined();
  });
});

describe('J, K and L', () => {
  it('L plays forward, and again at 2× then 4×', () => {
    expect(nextRate(0, 'l')).toBe(1);
    expect(nextRate(1, 'l')).toBe(2);
    expect(nextRate(2, 'l')).toBe(4);
    expect(nextRate(4, 'l')).toBe(4);
  });

  it('J plays backward the same way, and turns a forward play round', () => {
    expect(nextRate(0, 'j')).toBe(-1);
    expect(nextRate(-1, 'j')).toBe(-2);
    expect(nextRate(-4, 'j')).toBe(-4);
    expect(nextRate(2, 'j')).toBe(-1);
    expect(nextRate(-2, 'l')).toBe(1);
  });

  it('K stops', () => {
    expect(nextRate(4, 'k')).toBe(0);
  });
});

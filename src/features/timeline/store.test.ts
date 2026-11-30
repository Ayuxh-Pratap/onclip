import { describe, expect, it } from 'vitest';
import { createVideoSeed } from '@/data/memory/video-seed';
import { removeClip } from './timeline';
import { createTimelineStore, isClipSelected, selectedClipIds, soleClipId } from './store';

const open = () => createTimelineStore(createVideoSeed());

describe('timeline store', () => {
  it('opens at 7 seconds with the lower third selected, stopped, snapping, at 30px a second', () => {
    const state = open().getState();
    expect(state.time).toBe(7);
    expect(state.selection).toEqual({ kind: 'clip', ids: ['x2'] });
    expect(state).toMatchObject({ playing: false, rate: 0, loop: false, snap: true, zoom: 30 });
    expect(state.clipboard).toEqual([]);
  });

  it('opens an empty project at the start with nothing selected', () => {
    const video = createVideoSeed();
    video.timeline.clips = [];
    const state = createTimelineStore(video).getState();
    expect(state.time).toBe(0);
    expect(state.selection).toBeNull();
  });

  it('chooses one clip, adds and takes away others, and chooses several at once', () => {
    const store = open();
    store.getState().selectClip('v1');
    expect(selectedClipIds(store.getState().selection)).toEqual(['v1']);
    store.getState().toggleClip('v2');
    expect(selectedClipIds(store.getState().selection)).toEqual(['v1', 'v2']);
    store.getState().toggleClip('v1');
    expect(soleClipId(store.getState().selection)).toBe('v2');
    store.getState().toggleClip('v2');
    expect(store.getState().selection).toBeNull();
    store.getState().selectClips(['v3', 'm1']);
    expect(isClipSelected(store.getState().selection, 'm1')).toBe(true);
    expect(soleClipId(store.getState().selection)).toBeNull();
  });

  it('drops the clips that are gone from the selection, and keeps the rest', () => {
    const store = open();
    store.getState().selectClips(['x2', 'v1']);
    store.getState().setTimeline(removeClip(store.getState().timeline, 'x2')!);
    expect(store.getState().selection).toEqual({ kind: 'clip', ids: ['v1'] });
    store.getState().setTimeline(removeClip(store.getState().timeline, 'v1')!);
    expect(store.getState().selection).toBeNull();
  });

  it('seeks within the length of the timeline', () => {
    const store = open();
    store.getState().seek(12.5);
    expect(store.getState().time).toBe(12.5);
    store.getState().seek(-3);
    expect(store.getState().time).toBe(0);
    store.getState().seek(99);
    expect(store.getState().time).toBe(30);
  });

  it('plays from the start when asked to play at the end', () => {
    const store = open();
    store.getState().seek(30);
    store.getState().setPlaying(true);
    expect(store.getState()).toMatchObject({ playing: true, rate: 1, time: 0 });
  });

  it('replays a clip after a change until that is switched off', () => {
    const store = open();
    expect(store.getState().replayOnChange).toBe(true);
    store.getState().setReplayOnChange(false);
    expect(store.getState().replayOnChange).toBe(false);
  });

  it('takes a file out of the media but can still name the clips that used it', () => {
    const store = open();
    store.getState().removeAsset('a5');
    expect(store.getState().removedAssets).toEqual(['a5']);
    expect(store.getState().assets.some((asset) => asset.id === 'a5')).toBe(true);
  });

  it('chooses a marker, which puts any chosen clips aside', () => {
    const store = open();
    store.getState().select({ kind: 'marker', id: 'k1' });
    expect(selectedClipIds(store.getState().selection)).toEqual([]);
  });

  it('plays a stretch once and stops at its end, for a replay', () => {
    const store = open();
    store.getState().playRange(4, 6);
    expect(store.getState()).toMatchObject({ time: 4, playing: true, rate: 1 });
    store.getState().advance(1);
    expect(store.getState().time).toBe(5);
    store.getState().advance(1.5);
    expect(store.getState()).toMatchObject({ time: 6, playing: false, rate: 0, playTo: null });
  });

  it('forgets the stretch once the person plays, pauses or moves the playhead', () => {
    const store = open();
    store.getState().playRange(4, 6);
    store.getState().seek(10);
    expect(store.getState().playTo).toBeNull();
    store.getState().playRange(4, 6);
    store.getState().setRate(0);
    expect(store.getState().playTo).toBeNull();
    store.getState().playRange(4, 6);
    store.getState().setRate(2);
    expect(store.getState().playTo).toBeNull();
  });

  it('advances at the rate, and stops at the end', () => {
    const store = open();
    store.getState().setRate(2);
    store.getState().advance(0.5);
    expect(store.getState().time).toBe(8);
    store.getState().advance(40);
    expect(store.getState()).toMatchObject({ playing: false, rate: 0, time: 30 });
  });

  it('plays backward, and stops at the start', () => {
    const store = open();
    store.getState().setRate(-1);
    store.getState().advance(2);
    expect(store.getState().time).toBe(5);
    store.getState().advance(10);
    expect(store.getState()).toMatchObject({ playing: false, time: 0 });
  });

  it('plays backward from the end when asked at the start', () => {
    const store = open();
    store.getState().seek(0);
    store.getState().setRate(-1);
    expect(store.getState().time).toBe(30);
  });

  it('goes back to the start at the end when looping', () => {
    const store = open();
    store.getState().setLoop(true);
    store.getState().setPlaying(true);
    store.getState().advance(40);
    expect(store.getState()).toMatchObject({ playing: true, time: 0 });
  });

  it('does not advance while stopped', () => {
    const store = open();
    store.getState().advance(1);
    expect(store.getState().time).toBe(7);
  });

  it('keeps the zoom whole and within its limits', () => {
    const store = open();
    store.getState().setZoom(500);
    expect(store.getState().zoom).toBe(140);
    store.getState().setZoom(20.4);
    expect(store.getState().zoom).toBe(20);
  });

  it('fits the length into a width, and a second fit goes back to the zoom it came from', () => {
    const store = open();
    store.getState().toggleFit(900);
    expect(store.getState()).toMatchObject({ zoom: 30, fitReturn: null });
    store.getState().setZoom(60);
    store.getState().toggleFit(900);
    expect(store.getState()).toMatchObject({ zoom: 30, fitReturn: 60 });
    store.getState().toggleFit(900);
    expect(store.getState()).toMatchObject({ zoom: 60, fitReturn: null });
  });

  it('forgets the way back once the zoom is changed after a fit', () => {
    const store = open();
    store.getState().setZoom(60);
    store.getState().toggleFit(900);
    store.getState().setZoom(45);
    expect(store.getState().fitReturn).toBeNull();
  });

  it('shows and clears the snap line', () => {
    const store = open();
    store.getState().setSnapLine(8);
    expect(store.getState().snapLine).toBe(8);
    store.getState().setSnapLine(null);
    expect(store.getState().snapLine).toBeNull();
  });

  it('holds a group drag while it lasts, for every chosen clip to draw', () => {
    const store = open();
    expect(store.getState().groupDrag).toBeNull();
    store.getState().setGroupDrag({ ids: ['v1', 'v2'], delta: 1.5 });
    expect(store.getState().groupDrag).toEqual({ ids: ['v1', 'v2'], delta: 1.5 });
    store.getState().setGroupDrag(null);
    expect(store.getState().groupDrag).toBeNull();
  });

  it('holds the files coming in while an import runs', () => {
    const store = open();
    expect(store.getState().importing).toEqual([]);
    store.getState().setImporting([{ name: 'Market walk.mp4', progress: 40 }]);
    expect(store.getState().importing).toEqual([{ name: 'Market walk.mp4', progress: 40 }]);
  });

  it('adds imported files to the media', () => {
    const store = open();
    store.getState().addAssets([{ id: 'i1', name: 'New.mp4', kind: 'video', length: 4 }]);
    expect(store.getState().assets.at(-1)?.name).toBe('New.mp4');
  });

  it('hands out ids no clip, caption or marker has', () => {
    const store = open();
    const first = store.getState().newId('c');
    const second = store.getState().newId('c');
    expect(first).not.toBe(second);
    expect(store.getState().timeline.clips.map((clip) => clip.id)).not.toContain(first);
  });
});

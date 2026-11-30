import { describe, expect, it } from 'vitest';
import { DataSourceError } from '../data-source';
import { createMemoryDataSource } from './memory-data-source';
import { createSeedSnapshot, parseBlocks } from './seed';

describe('seed', () => {
  const seed = createSeedSnapshot();

  it('is the sample project', () => {
    expect(seed.project.name).toBe('Sunday Sauce, episode 4');
    expect(seed.project.branch).toBe('ldavinci/skylark');
    expect(seed.pages.map((page) => page.name)).toEqual(['Canvas']);
  });

  it('lays nine frames on a four-column grid', () => {
    expect(seed.frames).toHaveLength(9);
    expect(seed.frames[0]).toMatchObject({ name: 'Home', x: 0, y: 0, width: 1512, height: 982 });
    expect(seed.frames[4]).toMatchObject({ name: 'Settings / Billing', x: 0, y: 1140 });
    expect(seed.frames[8]).toMatchObject({ x: 0, y: 2280 });
    expect(seed.frames.every((frame) => frame.pageId === seed.currentPageId)).toBe(true);
  });

  it('alternates eight prompts and replies', () => {
    expect(seed.transcript).toHaveLength(16);
    expect(seed.transcript.map((message) => message.role).slice(0, 4)).toEqual([
      'user',
      'assistant',
      'user',
      'assistant',
    ]);
    expect(seed.transcript.at(-1)?.durationMs).toBe(16_400);
  });

  it('selects a model that exists', () => {
    expect(seed.models.map((model) => model.id)).toContain(seed.selection.modelId);
    expect(seed.usage).toEqual({ contextTokens: 80_500, contextWindow: 200_000 });
  });

  it('returns a copy nobody else can change', () => {
    const other = createSeedSnapshot();
    other.frames.length = 0;
    expect(createSeedSnapshot().frames).toHaveLength(9);
  });
});

describe('video seed', () => {
  const { video } = createSeedSnapshot();

  it('is a 30 fps, 16:9 project with five tracks, top to bottom', () => {
    expect(video.fps).toBe(30);
    expect(video.timeline.ratio).toBe('16:9');
    expect(video.tracks.map((track) => track.name)).toEqual([
      'Overlays',
      'Video',
      'Voiceover',
      'Music',
      'Captions',
    ]);
  });

  it('has six shots, a voiceover and two pieces of music', () => {
    expect(video.assets.filter((asset) => asset.kind === 'video')).toHaveLength(6);
    expect(video.assets.filter((asset) => asset.kind === 'voice')).toHaveLength(1);
    expect(video.assets.filter((asset) => asset.kind === 'music')).toHaveLength(2);
  });

  it('cuts four shots, two titles, the voiceover and music, and no captions', () => {
    const on = (track: string) => video.timeline.clips.filter((clip) => clip.track === track);
    expect(on('video').map((clip) => clip.start)).toEqual([0, 8, 15, 24]);
    expect(on('text').map((clip) => ('text' in clip ? clip.text : ''))).toEqual([
      'Sunday Sauce',
      'Lina Moreau · Episode 4',
    ]);
    expect(on('voice')).toHaveLength(1);
    expect(on('music')).toHaveLength(1);
    expect(video.timeline.cues).toEqual([]);
  });

  it('places every media clip on an asset that exists', () => {
    const ids = new Set(video.assets.map((asset) => asset.id));
    for (const clip of video.timeline.clips) {
      if ('assetId' in clip) expect(ids.has(clip.assetId)).toBe(true);
    }
  });
});

describe('video seed, slice 2', () => {
  const { video } = createSeedSnapshot();

  it('offers photos and elements for the Overlays track', () => {
    expect(video.assets.filter((asset) => asset.kind === 'photo').length).toBeGreaterThanOrEqual(2);
    expect(video.assets.filter((asset) => asset.kind === 'element').length).toBeGreaterThanOrEqual(
      3,
    );
    for (const asset of video.assets) {
      if (asset.kind === 'photo' || asset.kind === 'element') expect(asset.length).toBeUndefined();
    }
  });

  it('opens with every track on, unlocked and at full level, no markers, boxed captions', () => {
    expect(video.timeline.markers).toEqual([]);
    expect(video.timeline.captionStyle).toBe('box');
    expect(video.timeline.tracks.music).toEqual({
      muted: false,
      hidden: false,
      locked: false,
      volume: 100,
    });
  });
});

describe('parseBlocks', () => {
  it('reads paragraphs and lists', () => {
    expect(parseBlocks('One.\n\n- a\n- b\n\nTwo.')).toEqual([
      { type: 'paragraph', text: 'One.' },
      { type: 'list', items: ['a', 'b'] },
      { type: 'paragraph', text: 'Two.' },
    ]);
  });

  it('joins a wrapped paragraph and drops empty chunks', () => {
    expect(parseBlocks('a\nb\n\n\n')).toEqual([{ type: 'paragraph', text: 'a b' }]);
  });
});

describe('memory data source', () => {
  it('opens with the seed', async () => {
    const source = createMemoryDataSource();
    expect(await source.getSnapshot()).toEqual(createSeedSnapshot());
  });

  it('appends a sent message to the transcript and returns it', async () => {
    const source = createMemoryDataSource();
    const sent = await source.sendMessage({ text: '  Make it darker.  ' });

    expect(sent.role).toBe('user');
    expect(sent.blocks).toEqual([{ type: 'paragraph', text: 'Make it darker.' }]);
    const { transcript } = await source.getSnapshot();
    expect(transcript).toHaveLength(17);
    expect(transcript.at(-1)).toEqual(sent);
  });

  it('gives each sent message its own id', async () => {
    const source = createMemoryDataSource();
    const first = await source.sendMessage({ text: 'one' });
    const second = await source.sendMessage({ text: 'two' });
    expect(first.id).not.toBe(second.id);
  });

  it('refuses an empty message', async () => {
    const source = createMemoryDataSource();
    await expect(source.sendMessage({ text: '   ' })).rejects.toBeInstanceOf(DataSourceError);
    expect((await source.getSnapshot()).transcript).toHaveLength(16);
  });

  it('empties the transcript for a new chat and keeps the rest', async () => {
    const source = createMemoryDataSource();
    await source.clearTranscript();
    const snapshot = await source.getSnapshot();
    expect(snapshot.transcript).toEqual([]);
    expect(snapshot.frames).toHaveLength(9);
  });

  it('stores the chosen model and effort', async () => {
    const source = createMemoryDataSource();
    expect(await source.setModel({ modelId: 'opus', effort: 'high' })).toEqual({
      modelId: 'opus',
      effort: 'high',
    });
    expect((await source.getSnapshot()).selection).toEqual({ modelId: 'opus', effort: 'high' });
  });

  it('drops an effort the model does not have', async () => {
    const source = createMemoryDataSource();
    expect(await source.setModel({ modelId: 'haiku', effort: 'high' })).toEqual({
      modelId: 'haiku',
      effort: null,
    });
  });

  it('refuses a model it does not know', async () => {
    const source = createMemoryDataSource();
    await expect(source.setModel({ modelId: 'nope', effort: null })).rejects.toBeInstanceOf(
      DataSourceError,
    );
  });

  it('stores the timeline and returns a copy of it', async () => {
    const source = createMemoryDataSource();
    const { video } = await source.getSnapshot();
    const next = {
      ...video.timeline,
      ratio: '9:16' as const,
      clips: video.timeline.clips.slice(1),
    };
    const stored = await source.saveTimeline(next);

    expect(stored).toEqual(next);
    expect(stored).not.toBe(next);
    expect((await source.getSnapshot()).video.timeline).toEqual(next);
  });

  it('imports files into the media and returns them with ids of their own', async () => {
    const source = createMemoryDataSource();
    const [first, second] = await source.importMedia([
      { name: 'Market walk.mp4', kind: 'video', length: 11 },
      { name: 'Logo.png', kind: 'photo' },
    ]);
    expect(first).toMatchObject({ name: 'Market walk.mp4', kind: 'video', length: 11 });
    expect(second?.kind).toBe('photo');
    expect(first?.id).not.toBe(second?.id);
    const { video } = await source.getSnapshot();
    expect(video.assets.map((asset) => asset.name)).toContain('Logo.png');
  });

  it('takes a file out of the media, and refuses one it does not have', async () => {
    const source = createMemoryDataSource();
    await source.removeMedia('a5');
    const { video } = await source.getSnapshot();
    expect(video.assets.map((asset) => asset.id)).not.toContain('a5');
    await expect(source.removeMedia('nothing')).rejects.toBeInstanceOf(DataSourceError);
  });

  it('refuses an import with no name', async () => {
    const source = createMemoryDataSource();
    await expect(
      source.importMedia([{ name: ' ', kind: 'music', length: 3 }]),
    ).rejects.toBeInstanceOf(DataSourceError);
  });

  it('renames the project, trimmed, and refuses an empty name', async () => {
    const source = createMemoryDataSource();
    expect(await source.renameProject('  Sunday Sauce, cut 2 ')).toMatchObject({
      name: 'Sunday Sauce, cut 2',
    });
    expect((await source.getSnapshot()).project.name).toBe('Sunday Sauce, cut 2');
    await expect(source.renameProject('   ')).rejects.toBeInstanceOf(DataSourceError);
  });

  it('hands out copies, so a caller cannot change the stored data', async () => {
    const source = createMemoryDataSource();
    const snapshot = await source.getSnapshot();
    snapshot.transcript.length = 0;
    expect((await source.getSnapshot()).transcript).toHaveLength(16);
  });

  it('keeps separate sources separate', async () => {
    const a = createMemoryDataSource();
    const b = createMemoryDataSource();
    await a.sendMessage({ text: 'only in a' });
    expect((await b.getSnapshot()).transcript).toHaveLength(16);
  });
});

import { describe, expect, it } from 'vitest';
import { DataSourceError } from '../data-source';
import { createMemoryDataSource } from './memory-data-source';
import { createSeedSnapshot, parseBlocks } from './seed';

describe('seed', () => {
  const seed = createSeedSnapshot();

  it('is the sample project', () => {
    expect(seed.project.name).toBe('Checkout redesign');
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

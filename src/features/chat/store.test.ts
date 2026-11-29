import { describe, expect, it } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import { createChatStore } from './store';

const open = () => createChatStore(createSeedSnapshot());

describe('chat store', () => {
  it('opens with the snapshot', () => {
    const state = open().getState();
    expect(state.transcript).toHaveLength(16);
    expect(state.selection).toEqual({ modelId: 'sonnet', effort: 'medium' });
    expect(state.draft).toBe('');
  });

  it('holds the draft', () => {
    const store = open();
    store.getState().setDraft('Make it darker');
    expect(store.getState().draft).toBe('Make it darker');
  });

  it('appends a message without changing the array it had', () => {
    const store = open();
    const before = store.getState().transcript;
    store.getState().appendMessage({ id: 'new', role: 'user', blocks: [] });
    expect(store.getState().transcript).toHaveLength(17);
    expect(store.getState().transcript.at(-1)?.id).toBe('new');
    expect(before).toHaveLength(16);
  });

  it('does not append the same message twice', () => {
    const store = open();
    const message = { id: 'new', role: 'user' as const, blocks: [] };
    store.getState().appendMessage(message);
    store.getState().appendMessage(message);
    expect(store.getState().transcript).toHaveLength(17);
  });

  it('clears the transcript and the draft for a new chat', () => {
    const store = open();
    store.getState().setDraft('half a thought');
    store.getState().clear();
    expect(store.getState().transcript).toEqual([]);
    expect(store.getState().draft).toBe('');
  });

  it('stores the selection', () => {
    const store = open();
    store.getState().setSelection({ modelId: 'haiku', effort: null });
    expect(store.getState().selection).toEqual({ modelId: 'haiku', effort: null });
  });

  it('can only send a draft with something in it', () => {
    const store = open();
    expect(store.getState().canSend()).toBe(false);
    store.getState().setDraft('   ');
    expect(store.getState().canSend()).toBe(false);
    store.getState().setDraft('Go');
    expect(store.getState().canSend()).toBe(true);
  });
});

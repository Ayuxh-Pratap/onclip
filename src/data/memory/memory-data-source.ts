import { DataSourceError, type EditorDataSource } from '../data-source';
import type { EditorSnapshot } from '../types';
import { createSeedSnapshot } from './seed';

/**
 * An in-memory implementation, for development and tests. It lives as long as the object does:
 * in the browser, until the page reloads.
 */
export function createMemoryDataSource(
  seed: EditorSnapshot = createSeedSnapshot(),
): EditorDataSource {
  const state = structuredClone(seed);
  let sent = 0;

  return {
    async getSnapshot() {
      return structuredClone(state);
    },

    async sendMessage({ text }) {
      const trimmed = text.trim();
      if (trimmed === '') throw new DataSourceError('A message needs some text.');
      sent += 1;
      const message = {
        id: `sent-${sent}`,
        role: 'user' as const,
        blocks: [{ type: 'paragraph' as const, text: trimmed }],
      };
      state.transcript.push(message);
      return structuredClone(message);
    },

    async clearTranscript() {
      state.transcript = [];
    },

    async setModel(selection) {
      const model = state.models.find((option) => option.id === selection.modelId);
      if (model === undefined) throw new DataSourceError(`Unknown model "${selection.modelId}".`);
      const effort =
        selection.effort !== null && model.efforts.includes(selection.effort)
          ? selection.effort
          : null;
      state.selection = { modelId: model.id, effort };
      return { ...state.selection };
    },
  };
}

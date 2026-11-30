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
  let imported = 0;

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

    async renameProject(name) {
      const trimmed = name.trim();
      if (trimmed === '') throw new DataSourceError('A project needs a name.');
      state.project.name = trimmed;
      return structuredClone(state.project);
    },

    async importMedia(files) {
      if (files.some((file) => file.name.trim() === '')) {
        throw new DataSourceError('A file to import needs a name.');
      }
      const added = files.map((file) => {
        imported += 1;
        return { ...file, name: file.name.trim(), id: `imported-${imported}` };
      });
      state.video.assets.push(...added);
      return structuredClone(added);
    },

    async removeMedia(id) {
      const index = state.video.assets.findIndex((asset) => asset.id === id);
      if (index < 0) throw new DataSourceError(`No file "${id}" in the media.`);
      state.video.assets.splice(index, 1);
    },

    async saveTimeline(timeline) {
      state.video.timeline = structuredClone(timeline);
      return structuredClone(state.video.timeline);
    },
  };
}

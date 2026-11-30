import type { EditorDataSource } from './data-source';
import { createMemoryDataSource } from './memory/memory-data-source';
import { createSeedSnapshot } from './memory/seed';
import type { EditorSnapshot } from './types';

export type { EditorDataSource, ImportFile, SendMessageInput } from './data-source';
export { DataSourceError } from './data-source';
export type * from './types';

/**
 * The composition root of the data layer. To use a real back end, return its implementation of
 * `EditorDataSource` here and read the first snapshot from it in `getInitialSnapshot`.
 */
export function createDataSource(initial: EditorSnapshot): EditorDataSource {
  return createMemoryDataSource(initial);
}

/** What the server renders the first paint from. */
export async function getInitialSnapshot(): Promise<EditorSnapshot> {
  return createSeedSnapshot();
}

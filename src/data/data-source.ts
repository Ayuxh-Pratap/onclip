import type { EditorSnapshot, ModelSelection, TranscriptMessage } from './types';

export interface SendMessageInput {
  text: string;
}

/**
 * The one seam between the shell and wherever its data lives. Components depend on this
 * interface only; `src/data/index.ts` chooses the implementation. A real back end implements
 * these three methods (over fetch, a socket, anything) and nothing else changes.
 */
export interface EditorDataSource {
  getSnapshot(): Promise<EditorSnapshot>;
  /** Appends a user message to the transcript and returns it as stored. */
  sendMessage(input: SendMessageInput): Promise<TranscriptMessage>;
  /** Starts a new chat: the transcript is emptied. */
  clearTranscript(): Promise<void>;
  /** Stores the model and effort for the next message and returns what was stored. */
  setModel(selection: ModelSelection): Promise<ModelSelection>;
}

export class DataSourceError extends Error {
  override readonly name = 'DataSourceError';
}

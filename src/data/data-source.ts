import type {
  EditorSnapshot,
  Project,
  MediaAsset,
  ModelSelection,
  Timeline,
  TranscriptMessage,
} from './types';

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
  /** Stores the video's edits (clips, captions, format) and returns what was stored. */
  saveTimeline(timeline: Timeline): Promise<Timeline>;
  /** Gives the project a new name and returns the project as stored. */
  renameProject(name: string): Promise<Project>;
  /** Adds files to the project's media and returns them as stored. */
  importMedia(files: ImportFile[]): Promise<MediaAsset[]>;
  /** Takes a file out of the project's media. */
  removeMedia(id: string): Promise<void>;
}

/** A file to import: its name, what it holds, and how long it runs (none for a still). */
export interface ImportFile {
  name: string;
  kind: MediaAsset['kind'];
  length?: number;
}

export class DataSourceError extends Error {
  override readonly name = 'DataSourceError';
}

/** The domain the editor shell shows. Plain data: every field survives JSON. */

export interface Project {
  id: string;
  name: string;
  /** The branch this workspace's edits are saved on. */
  branch: string;
  /** The repository this workspace is a copy of. */
  sourceName: string;
}

export interface Page {
  id: string;
  name: string;
}

/** A frame on a page's canvas, in canvas units. Frames are listed back to front. */
export interface CanvasFrame {
  id: string;
  pageId: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Artifact {
  id: string;
  name: string;
}

export type MessageRole = 'user' | 'assistant';

export type MessageBlock = { type: 'paragraph'; text: string } | { type: 'list'; items: string[] };

export interface TranscriptMessage {
  id: string;
  role: MessageRole;
  blocks: MessageBlock[];
  /** How long the assistant took, on an assistant message. */
  durationMs?: number;
}

export type Effort = 'low' | 'medium' | 'high';

export interface ModelOption {
  id: string;
  name: string;
  /** Empty when the model has no effort levels. */
  efforts: Effort[];
}

export interface ModelSelection {
  modelId: string;
  /** Null means the model's default effort. */
  effort: Effort | null;
}

export interface Usage {
  contextTokens: number;
  contextWindow: number;
}

/** Everything the shell opens with. */
export interface EditorSnapshot {
  project: Project;
  pages: Page[];
  currentPageId: string;
  frames: CanvasFrame[];
  artifacts: Artifact[];
  transcript: TranscriptMessage[];
  models: ModelOption[];
  selection: ModelSelection;
  usage: Usage;
}

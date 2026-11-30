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

// The video being edited. Times and lengths are in seconds.

export type AspectRatio = '16:9' | '9:16' | '1:1';

/** The five rows of the timeline, top to bottom. */
export type TrackId = 'text' | 'video' | 'voice' | 'music' | 'caption';

export interface Track {
  id: TrackId;
  name: string;
}

/** What a file holds: footage, a voiceover, music, a still photo, or an element (a sticker). */
export type MediaKind = 'video' | 'voice' | 'music' | 'photo' | 'element';

/** A file the project can use. */
export interface MediaAsset {
  id: string;
  name: string;
  kind: MediaKind;
  /** How long the file is. A still (a photo, an element) has none. */
  length?: number;
}

interface ClipBase {
  id: string;
  /** Where the clip starts on the timeline. */
  start: number;
  /** How long it plays on the timeline. */
  duration: number;
}

/** A piece of a media file placed on its track. */
export interface MediaClip extends ClipBase {
  track: 'video' | 'voice' | 'music';
  assetId: string;
  /** Where in the file the clip starts. */
  in: number;
  speed: number;
  /** 0 to 100. */
  volume: number;
  /** 0 to 100. */
  opacity: number;
  fadeIn: number;
  fadeOut: number;
}

export type TextStyle = 'title' | 'lower' | 'plain' | 'quote';
export type TextAnimation = 'none' | 'fade' | 'rise';

/** A title over the video. */
export interface TextClip extends ClipBase {
  track: 'text';
  text: string;
  font: string;
  weight: number;
  /** In pixels of a 1080-pixel-tall frame. */
  size: number;
  /** A hex colour such as #ffffff. */
  color: string;
  /** The centre, as a share of the frame's width and height. */
  x: number;
  y: number;
  style: TextStyle;
  animation: TextAnimation;
}

/** What else can be laid over the video, on the Overlays track. */
export type OverlayKind = 'photo' | 'video' | 'element';

/** A photo, a second video or an element laid over the main video. */
export interface OverlayClip extends ClipBase {
  track: 'text';
  overlay: OverlayKind;
  assetId: string;
  /** Where in the file it starts (a video overlay); 0 for a still. */
  in: number;
  /** The centre, as a share of the frame's width and height. */
  x: number;
  y: number;
  /** Its width as a share of the frame's width. */
  scale: number;
  /** 0 to 100. */
  opacity: number;
  /** A shape's colour, such as #ffffff. A photo or a video has none. */
  color?: string;
}

/** A stretch of plain colour on the video track: a pause, or room to fill later. */
export interface BlankClip extends ClipBase {
  track: 'video';
  blank: true;
  /** A colour such as #000000. */
  color: string;
}

export type Clip = MediaClip | TextClip | OverlayClip | BlankClip;

/** One line of captions. */
export interface CaptionCue {
  id: string;
  start: number;
  end: number;
  text: string;
}

export type CaptionStyle = 'box' | 'outline' | 'bold';

/** A named point on the ruler. */
export interface Marker {
  id: string;
  time: number;
  label: string;
}

/** A track's switches and its level. */
export interface TrackSettings {
  muted: boolean;
  hidden: boolean;
  locked: boolean;
  /** 0 to 100, for the tracks with sound. */
  volume: number;
}

/** Everything an edit can change, and so everything undo puts back and the source saves. */
export interface Timeline {
  ratio: AspectRatio;
  clips: Clip[];
  cues: CaptionCue[];
  captionStyle: CaptionStyle;
  markers: Marker[];
  tracks: Record<TrackId, TrackSettings>;
}

/** The video project the editor opens. */
export interface VideoProject {
  fps: number;
  tracks: Track[];
  assets: MediaAsset[];
  timeline: Timeline;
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
  video: VideoProject;
}

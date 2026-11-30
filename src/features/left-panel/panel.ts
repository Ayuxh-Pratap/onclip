// What the left panel's views show, worked out from the timeline. Pure: no React, no DOM.
import type { CaptionCue, ImportFile, MediaAsset, Timeline, TrackId } from '@/data';
import { clipKind, clipName, clipsOn, type ClipKind } from '@/features/timeline/timeline';

/** The files a press on Import brings in: the media is dummy until a real import exists. */
export const IMPORT_SAMPLE: readonly ImportFile[] = [
  { name: 'Market walk.mp4', kind: 'video', length: 11 },
  { name: 'Hands knead dough.mp4', kind: 'video', length: 9 },
];

/** How long one file takes to come in, and how far behind the one before the next one starts. */
const IMPORT_MS = 1850;
const STAGGER = 0.25;

/** How far the `index`th file of an import is, in whole percent, `elapsed` ms after it began. */
export function importProgress(elapsed: number, index: number): number {
  const share = elapsed / IMPORT_MS - index * STAGGER;
  return Math.round(Math.min(1, Math.max(0, share)) * 100);
}

export const importDone = (progress: readonly number[]): boolean =>
  progress.every((value) => value >= 100);

/** What a clip is, as its row's icon shows it. */
export type RowKind = ClipKind;

export interface TrackRow {
  id: string;
  name: string;
  start: number;
  kind: RowKind;
}

/** A track's clips in time order, as rows of a list. */
export function trackRows(
  timeline: Timeline,
  track: TrackId,
  assets: readonly MediaAsset[],
): TrackRow[] {
  return clipsOn(timeline, track).map((clip) => ({
    id: clip.id,
    name: clipName(clip, assets),
    start: clip.start,
    kind: clipKind(clip),
  }));
}

/**
 * The files a track's view offers from the media: Overlays takes photos and footage laid over
 * the video. Shapes are offered on their own (`shapesIn`).
 */
export function mediaFor(assets: readonly MediaAsset[], view: TrackId): MediaAsset[] {
  const kinds: Record<TrackId, readonly MediaAsset['kind'][]> = {
    text: ['photo', 'video'],
    video: ['video'],
    voice: ['voice'],
    music: ['music'],
    caption: [],
  };
  return assets.filter((asset) => kinds[view].includes(asset.kind));
}

/** The caption line the playhead is in. */
export const cueAt = (cues: readonly CaptionCue[], time: number): CaptionCue | undefined =>
  cues.find((cue) => time >= cue.start && time < cue.end);

/** The shapes that can be laid over the video. */
export const shapesIn = (assets: readonly MediaAsset[]): MediaAsset[] =>
  assets.filter((asset) => asset.kind === 'element');

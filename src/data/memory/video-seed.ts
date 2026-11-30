// Dummy footage for the editor: a 30-second cooking reel, the approved prototype's sample project.
// Nothing here is real media. Delete this file, or keep it for tests, when a real source arrives.
import { tokens } from '@/design-system/tokens';
import type { MediaAsset, Track, TrackId, TrackSettings, VideoProject } from '../types';

/** The sample titles are drawn in the design's primary text colour. */
const TITLE_COLOR = tokens.color.textPrimary;

const tracks: Track[] = [
  { id: 'text', name: 'Overlays' },
  { id: 'video', name: 'Video' },
  { id: 'voice', name: 'Voiceover' },
  { id: 'music', name: 'Music' },
  { id: 'caption', name: 'Captions' },
];

const assets: MediaAsset[] = [
  { id: 'a1', name: 'Kitchen wide.mp4', kind: 'video', length: 12 },
  { id: 'a2', name: 'Tomato close-up.mp4', kind: 'video', length: 9 },
  { id: 'a3', name: 'Plating.mp4', kind: 'video', length: 14 },
  { id: 'a4', name: 'Street outro.mp4', kind: 'video', length: 10 },
  { id: 'a5', name: 'Basil.mp4', kind: 'video', length: 8 },
  { id: 'a6', name: 'Flame.mp4', kind: 'video', length: 7 },
  { id: 'a7', name: 'Voiceover take 3.wav', kind: 'voice', length: 21 },
  { id: 'a8', name: 'Sunday stroll.mp3', kind: 'music', length: 60 },
  { id: 'a9', name: 'Late espresso.mp3', kind: 'music', length: 45 },
  { id: 'p1', name: 'Market stall.jpg', kind: 'photo' },
  { id: 'p2', name: 'Recipe card.png', kind: 'photo' },
  // The shapes that can be laid over the video.
  { id: 'e3', name: 'Rectangle', kind: 'element' },
  { id: 'e2', name: 'Circle', kind: 'element' },
  { id: 'e1', name: 'Arrow', kind: 'element' },
  { id: 'e4', name: 'Line', kind: 'element' },
];

const ON: TrackSettings = { muted: false, hidden: false, locked: false, volume: 100 };
const trackSettings = (): Record<TrackId, TrackSettings> => ({
  text: { ...ON },
  video: { ...ON },
  voice: { ...ON },
  music: { ...ON },
  caption: { ...ON },
});

const shot = (id: string, assetId: string, start: number, duration: number, inPoint: number) => ({
  id,
  track: 'video' as const,
  assetId,
  start,
  duration,
  in: inPoint,
  speed: 1,
  volume: 100,
  opacity: 100,
  fadeIn: 0,
  fadeOut: 0,
});

/** The project as the editor first opens it. */
export function createVideoSeed(): VideoProject {
  return {
    fps: 30,
    tracks,
    assets,
    timeline: {
      ratio: '16:9',
      clips: [
        shot('v1', 'a1', 0, 8, 1),
        shot('v2', 'a2', 8, 7, 0),
        shot('v3', 'a3', 15, 9, 2),
        shot('v4', 'a4', 24, 6, 0),
        {
          id: 'x1',
          track: 'text',
          start: 0.3,
          duration: 3.4,
          text: 'Sunday Sauce',
          font: 'Inter',
          weight: 700,
          size: 72,
          color: TITLE_COLOR,
          x: 0.5,
          y: 0.42,
          style: 'title',
          animation: 'rise',
        },
        {
          id: 'x2',
          track: 'text',
          start: 4,
          duration: 8,
          text: 'Lina Moreau · Episode 4',
          font: 'Inter',
          weight: 600,
          size: 30,
          color: TITLE_COLOR,
          x: 0.28,
          y: 0.83,
          style: 'lower',
          animation: 'fade',
        },
        { ...shot('o1', 'a7', 2, 20, 0), track: 'voice' },
        { ...shot('m1', 'a8', 0, 30, 0), track: 'music', volume: 70 },
      ],
      cues: [],
      captionStyle: 'box',
      markers: [],
      tracks: trackSettings(),
    },
  };
}

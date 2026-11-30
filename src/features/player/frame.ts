// How the player lays out its frame and draws titles over it. Pure, so it is tested alone.
import type { AspectRatio, TextClip } from '@/data';

export const RESOLUTION: Record<AspectRatio, { width: number; height: number; label: string }> = {
  '16:9': { width: 1920, height: 1080, label: '1920 × 1080' },
  '9:16': { width: 1080, height: 1920, label: '1080 × 1920' },
  '1:1': { width: 1080, height: 1080, label: '1080 × 1080' },
};

/** The frame never gets smaller than this, so it stays something to point at. */
const SLIVER = { width: 40, height: 24 };
/** A title fades in over this long, and out over the second. */
const FADE_IN = 0.4;
const FADE_OUT = 0.3;
/** How far a rising title starts below its place, as a share of its font size. */
const RISE = 0.6;
/** Titles are sized for a frame this tall. */
const REFERENCE_HEIGHT = 1080;

const round = (value: number): number => Math.round(value * 100) / 100;

/** The largest frame of the ratio that fits the space. */
export function fitFrame(
  width: number,
  height: number,
  ratio: AspectRatio,
): { width: number; height: number } {
  const resolution = RESOLUTION[ratio];
  const scale = Math.min(width / resolution.width, height / resolution.height);
  return {
    width: Math.max(SLIVER.width, round(resolution.width * scale)),
    height: Math.max(SLIVER.height, round(resolution.height * scale)),
  };
}

/** A title's size in a frame `frameHeight` pixels tall. */
export function titleFontSize(title: TextClip, frameHeight: number): number {
  return round((title.size * frameHeight) / REFERENCE_HEIGHT);
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * How a title shows at `time`: its opacity, and how far below its place it still is, as a share
 * of its font size.
 */
export function titleEntrance(title: TextClip, time: number): { opacity: number; rise: number } {
  if (title.animation === 'none') return { opacity: 1, rise: 0 };
  const into = clamp01((time - title.start) / FADE_IN);
  const out = clamp01((title.start + title.duration - time) / FADE_OUT);
  return {
    opacity: round(Math.min(into, out)),
    rise: title.animation === 'rise' ? round((1 - into) * RISE) : 0,
  };
}

/** Room around a boxed title (a lower third, a quote), as shares of its font size. */
export function titleBoxPadding(fontSize: number): { x: number; y: number } {
  return { x: round(fontSize * 0.5), y: round(fontSize * 0.18) };
}

/** A title's line height, as a share of its font size. */
export const TITLE_LINE_HEIGHT = 1.35;

/** Where the line of captions sits in a frame and how large it is. */
export function captionLayout(frameHeight: number): {
  fontSize: number;
  bottom: number;
  inset: string;
  lineHeight: number;
} {
  return {
    fontSize: round(frameHeight * 0.045),
    bottom: round(frameHeight * 0.08),
    inset: '7%',
    lineHeight: 1.3,
  };
}

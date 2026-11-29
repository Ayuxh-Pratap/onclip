/**
 * How far the app may be from the benchmark screenshots.
 *
 * A pixel counts as different when pixelmatch scores it above THRESHOLD (0 to 1, on perceived
 * colour distance; 0.1 is its default and ignores only anti-aliasing noise). A size passes when
 * the share of different pixels is at most MAX_DIFFERENT.
 *
 * Nothing is masked. The app is known to differ from the benchmark in two ways, both counted in
 * the measured numbers below: the icons (Lucide, not Onlook's licensed set) and the logo (the
 * onclip mark). See docs/decisions.md.
 */
export const THRESHOLD = 0.1;

/** 0.4% of the pixels. Measured on Windows: laptop 0.24%, desktop 0.17%, wide 0.25%. */
export const MAX_DIFFERENT = 0.004;

export const SIZES = [
  { name: 'laptop', width: 1280, height: 720 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'wide', width: 1920, height: 1080 },
] as const;

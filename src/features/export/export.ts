// The export's options and what they make. Nothing renders yet: these name the choices and
// estimate the file, as the approved prototype does.

export const EXPORT_FORMATS = ['MP4', 'WebM', 'GIF'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_RESOLUTIONS = ['720p', '1080p', '4K'] as const;
export type ExportResolution = (typeof EXPORT_RESOLUTIONS)[number];

/** Megabytes per second of video, by resolution. */
const RATE: Record<ExportResolution, number> = { '720p': 0.7, '1080p': 1.4, '4K': 5.6 };

/** About how large the file will be, in whole megabytes. */
export function estimateSize(seconds: number, resolution: ExportResolution): number {
  return Math.round(seconds * RATE[resolution]);
}

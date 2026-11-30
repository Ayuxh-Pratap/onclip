import type { IconName } from '@/components/ui/icon';
import type { LeftView } from '@/features/editor/store';

/** Each view's name, as the rail and Inspect's × say it. */
export const VIEW_NAMES: Record<LeftView, string> = {
  media: 'Media',
  text: 'Overlays',
  video: 'Video',
  voice: 'Voiceover',
  music: 'Music',
  caption: 'Captions',
};

/** Each view's icon on the rail: the media, then the tracks' own icons. */
export const VIEW_ICONS: Record<LeftView, IconName> = {
  media: 'files',
  text: 'layers',
  video: 'film',
  voice: 'mic',
  music: 'music',
  caption: 'captions',
};

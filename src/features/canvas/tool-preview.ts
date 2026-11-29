// Ported from Onlook Studio (Apache-2.0): apps/studio/src/renderer/src/canvas/toolPreview/
// registry.ts and useToolPreview.ts. The card texts are Onlook's English strings.
import type { IconName } from '@/design-system/icons';

export const PREVIEW_IDS = [
  'select',
  'pan',
  'browser',
  'text',
  'artifact',
  'image',
  'run',
] as const;
export type PreviewId = (typeof PREVIEW_IDS)[number];

export interface PreviewEntry {
  id: PreviewId;
  /** One or two lines. */
  lines: readonly [string, string?];
  /** The keys shown on the card. */
  shortcut?: string;
  icon: IconName;
}

/** In toolbar order: the slide direction between cards reads from it. */
export const PREVIEWS: readonly PreviewEntry[] = [
  { id: 'select', lines: ['Select and move'], shortcut: 'v', icon: 'select' },
  { id: 'pan', lines: ['Pan the canvas'], shortcut: 'h', icon: 'pan' },
  { id: 'browser', lines: ['Add a browser'], shortcut: 'b', icon: 'browser' },
  { id: 'text', lines: ['Add text'], shortcut: 't', icon: 'text' },
  { id: 'artifact', lines: ['Add an artifact'], shortcut: 'a', icon: 'artifacts' },
  { id: 'image', lines: ['Add an image'], shortcut: 'mod+shift+k', icon: 'image' },
  { id: 'run', lines: ['Run your app', 'in every browser'], icon: 'run' },
];

export const previewEntry = (id: PreviewId): PreviewEntry => {
  const entry = PREVIEWS.find((preview) => preview.id === id);
  if (entry === undefined) throw new Error(`No preview for "${id}".`);
  return entry;
};

export interface PreviewState {
  current: PreviewId | null;
  /** The control the card was on before, while it is open. */
  previous: PreviewId | null;
  /** A control that was pressed: its card stays closed until the pointer has been away. */
  dismissed: PreviewId | null;
}

export const INITIAL_PREVIEW: PreviewState = { current: null, previous: null, dismissed: null };

export function enterPreview(state: PreviewState, id: PreviewId): PreviewState {
  if (state.dismissed === id || state.current === id) return state;
  return { current: id, previous: state.current, dismissed: null };
}

export function pressPreview(_state: PreviewState, id: PreviewId): PreviewState {
  return { current: null, previous: null, dismissed: id };
}

export function closePreview(state: PreviewState): PreviewState {
  return state.current === null ? state : { ...state, current: null, previous: null };
}

export function resetDismissal(state: PreviewState): PreviewState {
  return state.dismissed === null ? state : { ...state, dismissed: null };
}

/** Which side a card's content slides in from: 1 from the trailing side, -1 from the leading side. */
export function slideDirection(from: PreviewId | null, to: PreviewId): -1 | 0 | 1 {
  if (from === null || from === to) return 0;
  return PREVIEW_IDS.indexOf(to) > PREVIEW_IDS.indexOf(from) ? 1 : -1;
}

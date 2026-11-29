// The keys are those of Onlook Studio, apps/studio/src/renderer/src/shortcuts/registry.ts
// (Apache-2.0). Matching and scoping are UI SDK's (`useShortcut`).

export interface ShortcutEntry {
  /** Keys joined with "+". "mod" is Command on Apple platforms and Control elsewhere. */
  keys: string;
  description: string;
  /** Fires while a text field has focus. Only for chords: a bare letter must stay typeable. */
  allowInInput?: boolean;
  /** Keeps firing while the keys are held. */
  repeat?: boolean;
}

const definitions = {
  'chrome.toggle': {
    keys: 'mod+.',
    description: 'Hide the panels and show only the canvas',
    allowInInput: true,
  },
  'chrome.toggle-alt': {
    keys: 'mod+\\',
    description: 'Hide the panels and show only the canvas',
    allowInInput: true,
  },
  'tips.toggle': {
    keys: 'mod+/',
    description: 'Open or close keyboard shortcuts',
    allowInInput: true,
  },
  'mode.design': { keys: 'd', description: 'Design mode' },
  'mode.preview': { keys: 'p', description: 'Preview mode' },
  'tool.select': { keys: 'v', description: 'Move tool' },
  'tool.pan': { keys: 'h', description: 'Hand tool' },
  'zoom.in': { keys: 'shift+=', description: 'Zoom in', repeat: true },
  'zoom.out': { keys: 'shift+-', description: 'Zoom out', repeat: true },
  'zoom.fit': { keys: 'shift+1', description: 'Zoom to fit' },
  'zoom.selection': { keys: 'shift+2', description: 'Zoom to selection' },
  'zoom.actual': { keys: 'shift+0', description: 'Zoom to 100%' },
} as const satisfies Record<string, ShortcutEntry>;

export type ShortcutId = keyof typeof definitions;

export const SHORTCUTS: Readonly<Record<ShortcutId, ShortcutEntry>> = definitions;

export const shortcutKeys = (id: ShortcutId): string => SHORTCUTS[id].keys;

/** How the shortcuts are listed for the reader. */
export const SHORTCUT_GROUPS: readonly { title: string; ids: readonly ShortcutId[] }[] = [
  { title: 'Workspace', ids: ['chrome.toggle', 'chrome.toggle-alt', 'tips.toggle'] },
  { title: 'Mode', ids: ['mode.design', 'mode.preview'] },
  { title: 'Tools', ids: ['tool.select', 'tool.pan'] },
  { title: 'View', ids: ['zoom.in', 'zoom.out', 'zoom.fit', 'zoom.selection', 'zoom.actual'] },
];

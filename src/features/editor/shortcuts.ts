// The workspace keys are those of Onlook Studio, apps/studio/src/renderer/src/shortcuts/registry.ts
// (Apache-2.0); the editing keys are the approved onclip prototype's. Matching and scoping are
// UI SDK's (`useShortcut`).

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
    description: 'Hide the panels and show only the video',
    allowInInput: true,
  },
  'chrome.toggle-alt': {
    keys: 'mod+\\',
    description: 'Hide the panels and show only the video',
    allowInInput: true,
  },
  'tips.toggle': {
    keys: 'mod+/',
    description: 'Open or close keyboard shortcuts',
    allowInInput: true,
  },
  'mode.edit': { keys: 'e', description: 'Edit mode' },
  'mode.preview': { keys: 'p', description: 'Preview mode' },
  'tool.select': { keys: 'v', description: 'Select tool' },
  'tool.blade': { keys: 'b', description: 'Cut tool' },
  'tool.hand': { keys: 'h', description: 'Pan tool (hold to pan, then let go)' },
  'play.toggle': { keys: 'space', description: 'Play or pause' },
  'play.backward': { keys: 'j', description: 'Play backward (again for faster)' },
  'play.stop': { keys: 'k', description: 'Stop' },
  'play.forward': { keys: 'l', description: 'Play forward (again for faster)' },
  'seek.back': { keys: 'arrowleft', description: 'Back one frame', repeat: true },
  'seek.forward': { keys: 'arrowright', description: 'Forward one frame', repeat: true },
  'seek.back-second': { keys: 'shift+arrowleft', description: 'Back one second', repeat: true },
  'seek.forward-second': {
    keys: 'shift+arrowright',
    description: 'Forward one second',
    repeat: true,
  },
  'seek.start': { keys: 'home', description: 'Go to the start' },
  'seek.end': { keys: 'end', description: 'Go to the end' },
  'edit.split': { keys: 's', description: 'Split at the playhead' },
  'edit.title': { keys: 't', description: 'Add a title' },
  'edit.duplicate': { keys: 'mod+d', description: 'Duplicate the clip' },
  'edit.delete': { keys: 'delete', description: 'Delete the clips or the marker' },
  'edit.delete-alt': { keys: 'backspace', description: 'Delete the clips or the marker' },
  'edit.ripple-delete': {
    keys: 'shift+delete',
    description: 'Delete the clip and close the gap on its track',
  },
  'edit.ripple-delete-alt': {
    keys: 'shift+backspace',
    description: 'Delete the clip and close the gap on its track',
  },
  'edit.nudge-back': {
    keys: 'alt+arrowleft',
    description: 'Move the clips or the marker a frame earlier',
    repeat: true,
  },
  'edit.nudge-forward': {
    keys: 'alt+arrowright',
    description: 'Move the clips or the marker a frame later',
    repeat: true,
  },
  'edit.nudge-back-second': {
    keys: 'alt+shift+arrowleft',
    description: 'Move the clips or the marker a second earlier',
    repeat: true,
  },
  'edit.nudge-forward-second': {
    keys: 'alt+shift+arrowright',
    description: 'Move the clips or the marker a second later',
    repeat: true,
  },
  'edit.copy': { keys: 'mod+c', description: 'Copy the clips' },
  'edit.cut': { keys: 'mod+x', description: 'Cut the clips' },
  'edit.paste': { keys: 'mod+v', description: 'Paste at the playhead' },
  'marker.add': { keys: 'm', description: 'Add a marker at the playhead' },
  'marker.next': { keys: 'shift+m', description: 'Go to the next marker' },
  'marker.previous': { keys: 'alt+m', description: 'Go to the previous marker' },
  'edit.undo': { keys: 'mod+z', description: 'Undo' },
  'edit.redo': { keys: 'mod+shift+z', description: 'Redo' },
  'selection.clear': { keys: 'escape', description: 'Clear the selection, or go back to Edit' },
  'zoom.in': { keys: '=', description: 'Zoom the timeline in', repeat: true },
  'zoom.out': { keys: '-', description: 'Zoom the timeline out', repeat: true },
} as const satisfies Record<string, ShortcutEntry>;

export type ShortcutId = keyof typeof definitions;

export const SHORTCUTS: Readonly<Record<ShortcutId, ShortcutEntry>> = definitions;

export const shortcutKeys = (id: ShortcutId): string => SHORTCUTS[id].keys;

/** How the shortcuts are listed for the reader. */
export const SHORTCUT_GROUPS: readonly { title: string; ids: readonly ShortcutId[] }[] = [
  { title: 'Workspace', ids: ['chrome.toggle', 'chrome.toggle-alt', 'tips.toggle'] },
  { title: 'Mode', ids: ['mode.edit', 'mode.preview'] },
  { title: 'Tools', ids: ['tool.select', 'tool.blade', 'tool.hand'] },
  {
    title: 'Playback',
    ids: [
      'play.toggle',
      'play.backward',
      'play.stop',
      'play.forward',
      'seek.back',
      'seek.forward',
      'seek.back-second',
      'seek.forward-second',
      'seek.start',
      'seek.end',
    ],
  },
  {
    title: 'Edit',
    ids: [
      'edit.split',
      'edit.title',
      'edit.duplicate',
      'edit.delete',
      'edit.delete-alt',
      'edit.ripple-delete',
      'edit.ripple-delete-alt',
      'edit.nudge-back',
      'edit.nudge-forward',
      'edit.nudge-back-second',
      'edit.nudge-forward-second',
      'edit.copy',
      'edit.cut',
      'edit.paste',
      'edit.undo',
      'edit.redo',
      'selection.clear',
    ],
  },
  {
    title: 'Timeline',
    ids: ['marker.add', 'marker.next', 'marker.previous', 'zoom.in', 'zoom.out'],
  },
];

type ShortcutGroup = (typeof SHORTCUT_GROUPS)[number];

/**
 * The groups in two columns for the shortcuts list, in order: the split falls where the two
 * columns are nearest in height, counting a group's title as a row.
 */
export function shortcutColumns<T extends Pick<ShortcutGroup, 'ids'>>(
  groups: readonly T[],
): [T[], T[]] {
  const rows = groups.map((group) => group.ids.length + 1);
  const total = rows.reduce((sum, count) => sum + count, 0);
  let best = groups.length;
  let gap = Infinity;
  let above = 0;
  for (let index = 1; index <= groups.length; index += 1) {
    above += rows[index - 1] ?? 0;
    const difference = Math.abs(total - 2 * above);
    if (difference < gap) {
      gap = difference;
      best = index;
    }
  }
  return [groups.slice(0, best), groups.slice(best)];
}

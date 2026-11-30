import { describe, expect, it } from 'vitest';
import {
  SHORTCUT_GROUPS,
  SHORTCUTS,
  shortcutColumns,
  shortcutKeys,
  type ShortcutId,
} from './shortcuts';

describe('the shortcuts in two columns', () => {
  it('keeps the groups in order, each once, and splits where the columns come out nearest', () => {
    const [left, right] = shortcutColumns(SHORTCUT_GROUPS);
    expect([...left, ...right]).toEqual([...SHORTCUT_GROUPS]);
    expect(left.map((group) => group.title)).toEqual(['Workspace', 'Mode', 'Tools', 'Playback']);
    expect(right.map((group) => group.title)).toEqual(['Edit', 'Timeline']);
  });

  it('puts a single group in the first column', () => {
    const one = [{ title: 'Only', ids: ['mode.edit'] as const }];
    expect(shortcutColumns(one)).toEqual([one, []]);
  });
});

const ids = Object.keys(SHORTCUTS) as ShortcutId[];

describe('shortcut registry', () => {
  it('binds the workspace keys Onlook binds and the editing keys of the prototype', () => {
    expect(shortcutKeys('mode.edit')).toBe('e');
    expect(shortcutKeys('mode.preview')).toBe('p');
    expect(shortcutKeys('chrome.toggle')).toBe('mod+.');
    expect(shortcutKeys('chrome.toggle-alt')).toBe('mod+\\');
    expect(shortcutKeys('tool.select')).toBe('v');
    expect(shortcutKeys('tool.blade')).toBe('b');
    expect(shortcutKeys('tool.hand')).toBe('h');
    expect(shortcutKeys('play.toggle')).toBe('space');
    expect(shortcutKeys('edit.split')).toBe('s');
    expect(shortcutKeys('edit.undo')).toBe('mod+z');
    expect(shortcutKeys('edit.redo')).toBe('mod+shift+z');
  });

  it('binds the slice 2 timeline keys', () => {
    expect(shortcutKeys('edit.nudge-back')).toBe('alt+arrowleft');
    expect(shortcutKeys('edit.nudge-forward')).toBe('alt+arrowright');
    expect(shortcutKeys('edit.nudge-back-second')).toBe('alt+shift+arrowleft');
    expect(shortcutKeys('edit.nudge-forward-second')).toBe('alt+shift+arrowright');
    expect(shortcutKeys('edit.ripple-delete')).toBe('shift+delete');
    expect(shortcutKeys('edit.ripple-delete-alt')).toBe('shift+backspace');
    expect(shortcutKeys('edit.copy')).toBe('mod+c');
    expect(shortcutKeys('edit.cut')).toBe('mod+x');
    expect(shortcutKeys('edit.paste')).toBe('mod+v');
    expect(shortcutKeys('marker.add')).toBe('m');
    expect(shortcutKeys('marker.next')).toBe('shift+m');
    expect(shortcutKeys('marker.previous')).toBe('alt+m');
    expect(shortcutKeys('play.backward')).toBe('j');
    expect(shortcutKeys('play.stop')).toBe('k');
    expect(shortcutKeys('play.forward')).toBe('l');
  });

  it('gives every shortcut its own keys', () => {
    const keys = ids.map((id) => SHORTCUTS[id].keys);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('describes every shortcut', () => {
    for (const id of ids) expect(SHORTCUTS[id].description.length).toBeGreaterThan(3);
  });

  it('lets only chords fire while typing', () => {
    for (const id of ids) {
      const { keys, allowInInput } = SHORTCUTS[id];
      if (allowInInput) expect(keys, `${id} fires in a text field`).toMatch(/^mod\+/);
    }
    expect(SHORTCUTS['mode.edit'].allowInInput).toBeFalsy();
    expect(SHORTCUTS['chrome.toggle'].allowInInput).toBe(true);
  });

  it('lists every shortcut once, under a group', () => {
    const listed = SHORTCUT_GROUPS.flatMap((group) => group.ids);
    expect([...listed].sort()).toEqual([...ids].sort());
  });
});

import { describe, expect, it } from 'vitest';
import { SHORTCUT_GROUPS, SHORTCUTS, shortcutKeys, type ShortcutId } from './shortcuts';

const ids = Object.keys(SHORTCUTS) as ShortcutId[];

describe('shortcut registry', () => {
  it('binds the keys Onlook binds', () => {
    expect(shortcutKeys('mode.design')).toBe('d');
    expect(shortcutKeys('mode.preview')).toBe('p');
    expect(shortcutKeys('chrome.toggle')).toBe('mod+.');
    expect(shortcutKeys('chrome.toggle-alt')).toBe('mod+\\');
    expect(shortcutKeys('tool.select')).toBe('v');
    expect(shortcutKeys('tool.pan')).toBe('h');
    expect(shortcutKeys('zoom.fit')).toBe('shift+1');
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
    expect(SHORTCUTS['mode.design'].allowInInput).toBeFalsy();
    expect(SHORTCUTS['chrome.toggle'].allowInInput).toBe(true);
  });

  it('lists every shortcut once, under a group', () => {
    const listed = SHORTCUT_GROUPS.flatMap((group) => group.ids);
    expect([...listed].sort()).toEqual([...ids].sort());
  });
});

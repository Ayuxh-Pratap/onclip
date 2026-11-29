'use client';

import { useEffect } from 'react';
import { useShortcut } from '@/components/ui/shortcuts';
import { watchFocusModality } from '@/lib/focus-modality';
import { useEditorStoreApi } from './EditorStoreProvider';
import { SHORTCUTS, type ShortcutId } from './shortcuts';
import type { EditorStore } from './store';

/** What each shortcut does to the editor. */
const ACTIONS: Record<ShortcutId, (editor: EditorStore) => void> = {
  'chrome.toggle': (editor) => editor.toggleChrome(),
  'chrome.toggle-alt': (editor) => editor.toggleChrome(),
  'tips.toggle': (editor) => editor.setShortcutsOpen(!editor.shortcutsOpen),
  'mode.design': (editor) => editor.setMode('design'),
  'mode.preview': (editor) => editor.setMode('preview'),
  'tool.select': (editor) => editor.setTool('select'),
  'tool.pan': (editor) => editor.setTool('pan'),
  'zoom.in': (editor) => editor.runCanvasCommand('zoom-in'),
  'zoom.out': (editor) => editor.runCanvasCommand('zoom-out'),
  'zoom.fit': (editor) => editor.runCanvasCommand('zoom-fit'),
  'zoom.selection': (editor) => editor.runCanvasCommand('zoom-selection'),
  'zoom.actual': (editor) => editor.runCanvasCommand('zoom-actual'),
};

function Shortcut({ id }: { id: ShortcutId }) {
  const store = useEditorStoreApi();
  const { keys, description, allowInInput, repeat } = SHORTCUTS[id];
  useShortcut(keys, () => ACTIONS[id](store.getState()), { description, allowInInput, repeat });
  return null;
}

const IDS = Object.keys(SHORTCUTS) as ShortcutId[];

/**
 * Registers the editor's keyboard shortcuts while the editor is mounted. UI SDK matches the
 * keys, keeps bare letters out of text fields, and pauses them while a modal is open.
 */
export function EditorShortcuts() {
  // The focus ring is drawn only while the person moves focus with the keyboard.
  useEffect(() => watchFocusModality(document), []);
  return IDS.map((id) => <Shortcut key={id} id={id} />);
}

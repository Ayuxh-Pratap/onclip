'use client';

import { useEffect, useRef } from 'react';
import { useShortcut } from '@/components/ui/shortcuts';
import { useTimelineActions, useTimelineStoreApi } from '@/features/timeline/TimelineProvider';
import type { TimelineStore } from '@/features/timeline/store';
import { watchFocusModality } from '@/lib/focus-modality';
import { useEditorStoreApi } from './EditorStoreProvider';
import { SHORTCUTS, type ShortcutId } from './shortcuts';
import type { EditorStore } from './store';

type TimelineActions = ReturnType<typeof useTimelineActions>;

interface Targets {
  editor: EditorStore;
  timeline: TimelineStore;
  actions: TimelineActions;
  event: KeyboardEvent;
  /** Whether K is held down: with J or L it steps a frame instead of playing. */
  holdingK: boolean;
}

/** What each shortcut does. */
const ACTIONS: Record<ShortcutId, (targets: Targets) => void> = {
  'chrome.toggle': ({ editor }) => editor.toggleChrome(),
  'chrome.toggle-alt': ({ editor }) => editor.toggleChrome(),
  'tips.toggle': ({ editor }) => editor.setShortcutsOpen(!editor.shortcutsOpen),
  'mode.edit': ({ editor }) => editor.setMode('edit'),
  'mode.preview': ({ editor }) => editor.setMode('preview'),
  'tool.select': ({ editor }) => editor.setTool('select'),
  'tool.blade': ({ editor }) => editor.setTool('blade'),
  // Handled by the hold below: a tap chooses the pan tool, a hold pans until H is let go.
  'tool.hand': () => {},
  'play.toggle': ({ actions }) => actions.togglePlaying(),
  'play.backward': ({ actions, holdingK }) =>
    holdingK ? actions.stepFrames(-1) : actions.shuttle('j'),
  'play.stop': ({ actions }) => actions.shuttle('k'),
  'play.forward': ({ actions, holdingK }) =>
    holdingK ? actions.stepFrames(1) : actions.shuttle('l'),
  'seek.back': ({ actions }) => actions.stepFrames(-1),
  'seek.forward': ({ actions }) => actions.stepFrames(1),
  'seek.back-second': ({ actions, timeline }) => actions.seek(timeline.time - 1),
  'seek.forward-second': ({ actions, timeline }) => actions.seek(timeline.time + 1),
  'seek.start': ({ actions }) => actions.toStart(),
  'seek.end': ({ actions }) => actions.toEnd(),
  'edit.split': ({ actions, event }) => actions.split(event),
  'edit.title': ({ actions, event }) => actions.addTitle('title', event),
  'edit.duplicate': ({ actions, event }) => actions.duplicate(event),
  'edit.delete': ({ actions, event }) => actions.remove(event),
  'edit.delete-alt': ({ actions, event }) => actions.remove(event),
  'edit.ripple-delete': ({ actions, event }) => actions.rippleDelete(event),
  'edit.ripple-delete-alt': ({ actions, event }) => actions.rippleDelete(event),
  'edit.nudge-back': ({ actions, timeline, event }) => actions.nudge(-1 / timeline.fps, event),
  'edit.nudge-forward': ({ actions, timeline, event }) => actions.nudge(1 / timeline.fps, event),
  'edit.nudge-back-second': ({ actions, event }) => actions.nudge(-1, event),
  'edit.nudge-forward-second': ({ actions, event }) => actions.nudge(1, event),
  // Text chosen on the page (a chat message) copies as text, as the browser would.
  'edit.copy': ({ actions }) => {
    const text = document.getSelection()?.toString() ?? '';
    if (text === '') actions.copy();
    else void navigator.clipboard?.writeText(text).catch(() => {});
  },
  'edit.cut': ({ actions, event }) => actions.cut(event),
  'edit.paste': ({ actions, event }) => actions.paste(event),
  'marker.add': ({ actions, event }) => actions.addMarker(event),
  'marker.next': ({ actions }) => actions.nextMarker(),
  'marker.previous': ({ actions }) => actions.previousMarker(),
  'edit.undo': ({ actions }) => void actions.undo(),
  'edit.redo': ({ actions }) => void actions.redo(),
  'selection.clear': ({ editor, actions }) => {
    if (editor.mode !== 'edit') editor.setMode('edit');
    else actions.clearSelection();
  },
  'zoom.in': ({ actions }) => actions.zoomIn(),
  'zoom.out': ({ actions }) => actions.zoomOut(),
};

/** Shortcuts that only make sense while editing: in Preview the timeline has stepped aside. */
const EDIT_ONLY = new Set<ShortcutId>([
  'tool.select',
  'tool.blade',
  'tool.hand',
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
  'marker.add',
  'zoom.in',
  'zoom.out',
]);

function Shortcut({
  id,
  actions,
  holdingK,
}: {
  id: ShortcutId;
  actions: TimelineActions;
  holdingK: React.RefObject<boolean>;
}) {
  const editor = useEditorStoreApi();
  const timeline = useTimelineStoreApi();
  const { keys, description, allowInInput, repeat } = SHORTCUTS[id];
  useShortcut(
    keys,
    (event: KeyboardEvent) => {
      if (EDIT_ONLY.has(id) && editor.getState().mode !== 'edit') return;
      ACTIONS[id]({
        editor: editor.getState(),
        timeline: timeline.getState(),
        actions,
        event,
        holdingK: holdingK.current,
      });
    },
    { description, allowInInput, repeat },
  );
  return null;
}

const IDS = Object.keys(SHORTCUTS) as ShortcutId[];

/**
 * Registers the editor's keyboard shortcuts while the editor is mounted. UI SDK matches the
 * keys, keeps bare letters out of text fields, and pauses them while a modal is open.
 */
export function EditorShortcuts() {
  const actions = useTimelineActions();
  // The focus ring is drawn only while the person moves focus with the keyboard.
  useEffect(() => watchFocusModality(document), []);
  useHoldToPan();
  const holdingK = useHeldKey('k');
  return IDS.map((id) => <Shortcut key={id} id={id} actions={actions} holdingK={holdingK} />);
}

/** A press of H shorter than this is a tap: it chooses the pan tool and keeps it. */
const TAP = 250;

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * H, as editors use it: a tap chooses the pan tool; holding it turns the pointer into the pan
 * hand until it is let go, and then the tool before comes back. Not while typing, and not in
 * Preview, where the timeline has stepped aside.
 */
function useHoldToPan(): void {
  const editor = useEditorStoreApi();
  const held = useRef<{ since: number; before: EditorStore['tool'] } | null>(null);

  useEffect(() => {
    const down = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'h' || event.repeat || held.current !== null) return;
      if (event.ctrlKey || event.metaKey || event.altKey || typing(event.target)) return;
      const state = editor.getState();
      if (state.mode !== 'edit' || state.shortcutsOpen || state.exportOpen) return;
      held.current = { since: event.timeStamp, before: state.tool };
      state.setTool('hand');
    };
    const up = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'h' || held.current === null) return;
      const { since, before } = held.current;
      held.current = null;
      if (event.timeStamp - since >= TAP) editor.getState().setTool(before);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [editor]);
}

/** Whether a letter is held down, outside text fields. */
function useHeldKey(key: string): React.RefObject<boolean> {
  const held = useRef(false);
  useEffect(() => {
    const down = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() === key && !typing(event.target)) held.current = true;
    };
    const up = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() === key) held.current = false;
    };
    const reset = (): void => {
      held.current = false;
    };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
      window.removeEventListener('blur', reset);
    };
  }, [key]);
  return held;
}

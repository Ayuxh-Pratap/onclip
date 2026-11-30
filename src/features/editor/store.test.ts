import { describe, expect, it, vi } from 'vitest';
import {
  createEditorStore,
  selectCover,
  selectModeBandHidden,
  selectPanelsHidden,
  LEFT_VIEWS,
  TOOLS,
} from './store';

const open = () => createEditorStore({ currentPageId: 'canvas' });

describe('editor store', () => {
  it('opens in Edit with both panels at their default widths and the timeline docked', () => {
    const state = open().getState();
    expect(state.mode).toBe('edit');
    expect(state.dockHeight).toBe(252);
    expect(state.chromeHidden).toBe(false);
    expect(state.leftView).toBe('media');
    expect(state.inspecting).toBe(true);
    expect(state.panels).toEqual({ sidebar: 259, chat: 307 });
    expect(state.tool).toBe('select');
  });

  it('switches mode', () => {
    const store = open();
    store.getState().setMode('preview');
    expect(store.getState().mode).toBe('preview');
  });

  it('keeps the same state object when the mode does not change', () => {
    const store = open();
    const before = store.getState();
    store.getState().setMode('edit');
    expect(store.getState()).toBe(before);
  });

  it('toggles the chrome', () => {
    const store = open();
    store.getState().toggleChrome();
    expect(store.getState().chromeHidden).toBe(true);
    store.getState().toggleChrome();
    expect(store.getState().chromeHidden).toBe(false);
  });

  it('has six left panel views: the media, then one per track', () => {
    expect(LEFT_VIEWS).toEqual(['media', 'text', 'video', 'voice', 'music', 'caption']);
  });

  it('switches the left panel view, which puts Inspect aside until it is asked for again', () => {
    const store = open();
    store.getState().setLeftView('music');
    expect(store.getState()).toMatchObject({ leftView: 'music', inspecting: false });
    store.getState().setInspecting(true);
    expect(store.getState().inspecting).toBe(true);
    // Choosing the view already shown still puts Inspect aside.
    store.getState().setLeftView('music');
    expect(store.getState().inspecting).toBe(false);
  });

  it('shows the media as a list until a grid is chosen', () => {
    const store = open();
    expect(store.getState().mediaLayout).toBe('list');
    store.getState().setMediaLayout('grid');
    expect(store.getState().mediaLayout).toBe('grid');
  });

  it('clamps a panel width to its limits and the given maximum', () => {
    const store = open();
    store.getState().setPanelWidth('sidebar', 1000, 480);
    expect(store.getState().panels.sidebar).toBe(480);
    store.getState().setPanelWidth('sidebar', 10, 480);
    expect(store.getState().panels.sidebar).toBe(200);
    store.getState().setPanelWidth('chat', 700, 600);
    expect(store.getState().panels).toEqual({ sidebar: 200, chat: 600 });
  });

  it('picks a tool', () => {
    const store = open();
    for (const tool of TOOLS) {
      store.getState().setTool(tool);
      expect(store.getState().tool).toBe(tool);
    }
  });

  it('opens with the timeline between the panels, and cycles its width', () => {
    const store = open();
    expect(store.getState().dockSpan).toBe('between');
    store.getState().cycleDockSpan();
    expect(store.getState().dockSpan).toBe('left');
    store.getState().cycleDockSpan();
    expect(store.getState().dockSpan).toBe('full');
    store.getState().cycleDockSpan();
    expect(store.getState().dockSpan).toBe('between');
  });

  it('opens and closes the export dialog', () => {
    const store = open();
    store.getState().setExportOpen(true);
    expect(store.getState().exportOpen).toBe(true);
    store.getState().setExportOpen(false);
    expect(store.getState().exportOpen).toBe(false);
  });

  it('opens and closes the shortcuts list', () => {
    const store = open();
    store.getState().setShortcutsOpen(true);
    expect(store.getState().shortcutsOpen).toBe(true);
    store.getState().setShortcutsOpen(false);
    expect(store.getState().shortcutsOpen).toBe(false);
  });

  it('clamps the timeline height between 160 and 440', () => {
    const store = open();
    store.getState().setDockHeight(1000);
    expect(store.getState().dockHeight).toBe(440);
    store.getState().setDockHeight(20);
    expect(store.getState().dockHeight).toBe(160);
    store.getState().setDockHeight(300.4);
    expect(store.getState().dockHeight).toBe(300);
  });

  it('hands focus to the registered workspace', () => {
    const store = open();
    const focus = vi.fn();
    const unregister = store.getState().registerWorkspace(focus);
    store.getState().focusWorkspace();
    expect(focus).toHaveBeenCalledTimes(1);
    unregister();
    store.getState().focusWorkspace();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('does nothing when asked for focus while no workspace is mounted', () => {
    expect(() => open().getState().focusWorkspace()).not.toThrow();
  });

  it('keeps a newer workspace when an older one unregisters late', () => {
    const store = open();
    const first = vi.fn();
    const second = vi.fn();
    const unregisterFirst = store.getState().registerWorkspace(first);
    store.getState().registerWorkspace(second);
    unregisterFirst();
    store.getState().focusWorkspace();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe('selectors', () => {
  it('shows both panels in Edit', () => {
    expect(selectPanelsHidden(open().getState())).toEqual({ left: false, right: false });
  });

  it('hides both panels in Preview', () => {
    const store = open();
    store.getState().setMode('preview');
    expect(selectPanelsHidden(store.getState())).toEqual({ left: true, right: true });
  });

  it('hides both panels when the chrome is hidden', () => {
    const store = open();
    store.getState().toggleChrome();
    expect(selectPanelsHidden(store.getState())).toEqual({ left: true, right: true });
  });

  it('hides the mode band only when the chrome is hidden in Edit', () => {
    const store = open();
    expect(selectModeBandHidden(store.getState())).toBe(false);
    store.getState().toggleChrome();
    expect(selectModeBandHidden(store.getState())).toBe(true);
    store.getState().setMode('preview');
    expect(selectModeBandHidden(store.getState())).toBe(false);
  });

  it('reports what the panels and the timeline cover', () => {
    const store = open();
    expect(selectCover(store.getState())).toEqual({ start: 319, end: 307, bottom: 252 });
    store.getState().setMode('preview');
    expect(selectCover(store.getState())).toEqual({ start: 0, end: 0, bottom: 0 });
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  createEditorStore,
  selectCover,
  selectModeBandHidden,
  selectPanelsHidden,
  TOOLS,
} from './store';

const open = () => createEditorStore({ currentPageId: 'canvas' });

describe('editor store', () => {
  it('opens in Design with both panels at their default widths', () => {
    const state = open().getState();
    expect(state.mode).toBe('design');
    expect(state.chromeHidden).toBe(false);
    expect(state.leftView).toBe('files');
    expect(state.panels).toEqual({ sidebar: 259, chat: 307 });
    expect(state.pagesHeight).toBeUndefined();
    expect(state.tool).toBe('select');
    expect(state.selectedFrameId).toBeNull();
  });

  it('switches mode', () => {
    const store = open();
    store.getState().setMode('preview');
    expect(store.getState().mode).toBe('preview');
  });

  it('keeps the same state object when the mode does not change', () => {
    const store = open();
    const before = store.getState();
    store.getState().setMode('design');
    expect(store.getState()).toBe(before);
  });

  it('toggles the chrome', () => {
    const store = open();
    store.getState().toggleChrome();
    expect(store.getState().chromeHidden).toBe(true);
    store.getState().toggleChrome();
    expect(store.getState().chromeHidden).toBe(false);
  });

  it('switches the left panel view', () => {
    const store = open();
    store.getState().setLeftView('artifacts');
    expect(store.getState().leftView).toBe('artifacts');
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

  it('stores the Pages height clamped to the panel', () => {
    const store = open();
    store.getState().setPagesHeight(900, 777);
    expect(store.getState().pagesHeight).toBe(705);
    store.getState().setPagesHeight(10, 777);
    expect(store.getState().pagesHeight).toBe(72);
  });

  it('picks a tool', () => {
    const store = open();
    for (const tool of TOOLS) {
      store.getState().setTool(tool);
      expect(store.getState().tool).toBe(tool);
    }
  });

  it('selects and clears a frame', () => {
    const store = open();
    store.getState().selectFrame('frame-3');
    expect(store.getState().selectedFrameId).toBe('frame-3');
    store.getState().selectFrame(null);
    expect(store.getState().selectedFrameId).toBeNull();
  });

  it('records the camera zoom', () => {
    const store = open();
    store.getState().setZoom(0.25);
    expect(store.getState().zoom).toBe(0.25);
  });

  it('opens and closes the shortcuts list', () => {
    const store = open();
    store.getState().setShortcutsOpen(true);
    expect(store.getState().shortcutsOpen).toBe(true);
    store.getState().setShortcutsOpen(false);
    expect(store.getState().shortcutsOpen).toBe(false);
  });

  it('sends camera commands to the registered canvas', () => {
    const store = open();
    const canvas = vi.fn();
    const unregister = store.getState().registerCanvas(canvas);
    store.getState().runCanvasCommand('zoom-fit');
    expect(canvas).toHaveBeenCalledExactlyOnceWith('zoom-fit');
    unregister();
    store.getState().runCanvasCommand('zoom-in');
    expect(canvas).toHaveBeenCalledTimes(1);
  });

  it('ignores camera commands while no canvas is mounted', () => {
    expect(() => open().getState().runCanvasCommand('zoom-in')).not.toThrow();
  });

  it('keeps a newer canvas when an older one unregisters late', () => {
    const store = open();
    const first = vi.fn();
    const second = vi.fn();
    const unregisterFirst = store.getState().registerCanvas(first);
    store.getState().registerCanvas(second);
    unregisterFirst();
    store.getState().runCanvasCommand('zoom-out');
    expect(second).toHaveBeenCalledWith('zoom-out');
  });

  it('toggles whether the app is running', () => {
    const store = open();
    store.getState().toggleRunning();
    expect(store.getState().running).toBe(true);
  });
});

describe('selectors', () => {
  it('shows both panels in Design', () => {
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

  it('hides the mode band only when the chrome is hidden in Design', () => {
    const store = open();
    expect(selectModeBandHidden(store.getState())).toBe(false);
    store.getState().toggleChrome();
    expect(selectModeBandHidden(store.getState())).toBe(true);
    store.getState().setMode('preview');
    expect(selectModeBandHidden(store.getState())).toBe(false);
  });

  it('reports what the panels cover', () => {
    const store = open();
    expect(selectCover(store.getState())).toEqual({ start: 319, end: 307 });
    store.getState().setMode('preview');
    expect(selectCover(store.getState())).toEqual({ start: 0, end: 0 });
  });
});

import { createStore, type StoreApi } from 'zustand/vanilla';
import { tokens } from '@/design-system/tokens';
import {
  clampPanelWidth,
  PANEL_DEFAULTS,
  panelCover,
  type PanelCover,
  type PanelId,
  type PanelWidths,
} from './panels';

const DOCK = {
  height: tokens.layout.dock,
  min: tokens.layout.dockMin,
  max: tokens.layout.dockMax,
};

export type EditorMode = 'edit' | 'preview';

/**
 * How wide the timeline runs: between the left panel and the chat, also under the left panel, or
 * under both panels, across the whole window after the rail.
 */
export const DOCK_SPANS = ['between', 'left', 'full'] as const;
export type DockSpan = (typeof DOCK_SPANS)[number];
/**
 * The left panel's views, one per rail button: the project's media, then one per track (named by
 * the track's id), where things are added to that track.
 */
export const LEFT_VIEWS = ['media', 'text', 'video', 'voice', 'music', 'caption'] as const;
export type LeftView = (typeof LEFT_VIEWS)[number];

/** How the media shows its files: rows with a name, or cards with a picture. */
export type MediaLayout = 'list' | 'grid';

/** What a press on the timeline does: select and drag, cut a clip, or pan. */
export const TOOLS = ['select', 'blade', 'hand'] as const;
export type Tool = (typeof TOOLS)[number];

export interface EditorState {
  mode: EditorMode;
  /** The panels and the mode band are put away, leaving the canvas (mod+. or mod+\). */
  chromeHidden: boolean;
  leftView: LeftView;
  /**
   * The left panel shows the selected clip (Inspect) instead of its view. A new selection turns
   * it on; choosing a view on the rail turns it off.
   */
  inspecting: boolean;
  mediaLayout: MediaLayout;
  panels: PanelWidths;
  /** The timeline dock's height in pixels. */
  dockHeight: number;
  dockSpan: DockSpan;
  tool: Tool;
  currentPageId: string;
  /** The keyboard shortcuts list is open. */
  shortcutsOpen: boolean;
  /** The export dialog is open. */
  exportOpen: boolean;
}

export interface EditorActions {
  setMode: (mode: EditorMode) => void;
  toggleChrome: () => void;
  /** Shows a view, putting Inspect aside. */
  setLeftView: (view: LeftView) => void;
  setInspecting: (inspecting: boolean) => void;
  setMediaLayout: (layout: MediaLayout) => void;
  /** `max` is the panel's current maximum, which depends on where the mode switch is. */
  setPanelWidth: (panel: PanelId, width: number, max: number) => void;
  setDockHeight: (height: number) => void;
  /** The next width: between the panels, then under the left panel, then full. */
  cycleDockSpan: () => void;
  setTool: (tool: Tool) => void;
  setShortcutsOpen: (open: boolean) => void;
  setExportOpen: (open: boolean) => void;
  /**
   * The surface the editing keys act on (the timeline) registers how to focus it. Returns the
   * way to unregister.
   */
  registerWorkspace: (focus: () => void) => () => void;
  /** A tool chosen with the pointer hands focus back to the workspace. Nothing while none is mounted. */
  focusWorkspace: () => void;
}

export type EditorStore = EditorState & EditorActions;

export function createEditorStore(
  initial: Partial<EditorState> & Pick<EditorState, 'currentPageId'>,
): StoreApi<EditorStore> {
  let workspace: (() => void) | null = null;

  return createStore<EditorStore>()((set, get) => ({
    mode: 'edit',
    chromeHidden: false,
    leftView: 'media',
    inspecting: true,
    mediaLayout: 'list',
    panels: { ...PANEL_DEFAULTS },
    dockHeight: DOCK.height,
    dockSpan: 'between',
    tool: 'select',
    shortcutsOpen: false,
    exportOpen: false,
    ...initial,

    setMode: (mode) => {
      if (get().mode !== mode) set({ mode });
    },
    toggleChrome: () => set({ chromeHidden: !get().chromeHidden }),
    setLeftView: (leftView) => {
      if (get().leftView !== leftView || get().inspecting) set({ leftView, inspecting: false });
    },
    setInspecting: (inspecting) => {
      if (get().inspecting !== inspecting) set({ inspecting });
    },
    setMediaLayout: (mediaLayout) => {
      if (get().mediaLayout !== mediaLayout) set({ mediaLayout });
    },
    setPanelWidth: (panel, width, max) => {
      const next = clampPanelWidth(panel, width, max);
      // A drag fires on every pointer move past a bound; an unchanged width must not notify.
      if (get().panels[panel] !== next) set({ panels: { ...get().panels, [panel]: next } });
    },
    setDockHeight: (height) => {
      const next = Math.round(Math.min(DOCK.max, Math.max(DOCK.min, height)));
      if (get().dockHeight !== next) set({ dockHeight: next });
    },
    cycleDockSpan: () => {
      const index = DOCK_SPANS.indexOf(get().dockSpan);
      set({ dockSpan: DOCK_SPANS[(index + 1) % DOCK_SPANS.length] });
    },
    setTool: (tool) => {
      if (get().tool !== tool) set({ tool });
    },
    setExportOpen: (exportOpen) => {
      if (get().exportOpen !== exportOpen) set({ exportOpen });
    },
    setShortcutsOpen: (shortcutsOpen) => {
      if (get().shortcutsOpen !== shortcutsOpen) set({ shortcutsOpen });
    },
    registerWorkspace: (focus) => {
      workspace = focus;
      return () => {
        if (workspace === focus) workspace = null;
      };
    },
    focusWorkspace: () => workspace?.(),
  }));
}

/** Preview and "hide chrome" both put the panels away; the widths are kept. */
export function selectPanelsHidden(state: EditorState): { left: boolean; right: boolean } {
  const hidden = state.mode !== 'edit' || state.chromeHidden;
  return { left: hidden, right: hidden };
}

/** The band stays outside Edit so there is a way back. */
export function selectModeBandHidden(state: EditorState): boolean {
  return state.chromeHidden && state.mode === 'edit';
}

/** What the panels and the timeline dock cover of the ground, in window pixels. */
export interface EditorCover extends PanelCover {
  bottom: number;
}

export function selectCover(state: EditorState): EditorCover {
  const hidden = selectPanelsHidden(state);
  return { ...panelCover(state.panels, hidden), bottom: hidden.left ? 0 : state.dockHeight };
}

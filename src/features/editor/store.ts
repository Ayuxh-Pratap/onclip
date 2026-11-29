import { createStore, type StoreApi } from 'zustand/vanilla';
import { clampPagesHeight } from '@/features/left-panel/page-split';
import {
  clampPanelWidth,
  PANEL_DEFAULTS,
  panelCover,
  type PanelCover,
  type PanelId,
  type PanelWidths,
} from './panels';

export type EditorMode = 'design' | 'preview';
export type LeftView = 'files' | 'artifacts';

export const CANVAS_COMMANDS = [
  'zoom-in',
  'zoom-out',
  'zoom-actual',
  'zoom-fit',
  'zoom-selection',
  'focus',
] as const;
/** What the menus, shortcuts and tools can ask of the canvas: move its camera, or take focus. */
export type CanvasCommand = (typeof CANVAS_COMMANDS)[number];

export const TOOLS = ['select', 'pan', 'browser', 'text', 'artifact'] as const;
export type Tool = (typeof TOOLS)[number];

export interface EditorState {
  mode: EditorMode;
  /** The panels and the mode band are put away, leaving the canvas (mod+. or mod+\). */
  chromeHidden: boolean;
  leftView: LeftView;
  panels: PanelWidths;
  /** The Pages section's height once the split has been dragged; undefined while it hugs its rows. */
  pagesHeight: number | undefined;
  tool: Tool;
  currentPageId: string;
  selectedFrameId: string | null;
  /** The canvas camera's zoom, mirrored here for the parts that depend on it. */
  zoom: number;
  running: boolean;
  /** The keyboard shortcuts list is open. */
  shortcutsOpen: boolean;
}

export interface EditorActions {
  setMode: (mode: EditorMode) => void;
  toggleChrome: () => void;
  setLeftView: (view: LeftView) => void;
  /** `max` is the panel's current maximum, which depends on where the mode switch is. */
  setPanelWidth: (panel: PanelId, width: number, max: number) => void;
  setPagesHeight: (height: number, panelHeight: number) => void;
  setTool: (tool: Tool) => void;
  selectFrame: (frameId: string | null) => void;
  setZoom: (zoom: number) => void;
  toggleRunning: () => void;
  setShortcutsOpen: (open: boolean) => void;
  /** The mounted canvas registers itself to receive camera commands. Returns the way to unregister. */
  registerCanvas: (handler: (command: CanvasCommand) => void) => () => void;
  /** Does nothing while no canvas is mounted. */
  runCanvasCommand: (command: CanvasCommand) => void;
}

export type EditorStore = EditorState & EditorActions;

export function createEditorStore(
  initial: Partial<EditorState> & Pick<EditorState, 'currentPageId'>,
): StoreApi<EditorStore> {
  let canvas: ((command: CanvasCommand) => void) | null = null;

  return createStore<EditorStore>()((set, get) => ({
    mode: 'design',
    chromeHidden: false,
    leftView: 'files',
    panels: { ...PANEL_DEFAULTS },
    pagesHeight: undefined,
    tool: 'select',
    selectedFrameId: null,
    zoom: 1,
    running: false,
    shortcutsOpen: false,
    ...initial,

    setMode: (mode) => {
      if (get().mode !== mode) set({ mode });
    },
    toggleChrome: () => set({ chromeHidden: !get().chromeHidden }),
    setLeftView: (leftView) => {
      if (get().leftView !== leftView) set({ leftView });
    },
    setPanelWidth: (panel, width, max) => {
      const next = clampPanelWidth(panel, width, max);
      // A drag fires on every pointer move past a bound; an unchanged width must not notify.
      if (get().panels[panel] !== next) set({ panels: { ...get().panels, [panel]: next } });
    },
    setPagesHeight: (height, panelHeight) => {
      const next = clampPagesHeight(height, panelHeight);
      if (get().pagesHeight !== next) set({ pagesHeight: next });
    },
    setTool: (tool) => {
      if (get().tool !== tool) set({ tool });
    },
    selectFrame: (selectedFrameId) => {
      if (get().selectedFrameId !== selectedFrameId) set({ selectedFrameId });
    },
    setZoom: (zoom) => {
      if (get().zoom !== zoom) set({ zoom });
    },
    toggleRunning: () => set({ running: !get().running }),
    setShortcutsOpen: (shortcutsOpen) => {
      if (get().shortcutsOpen !== shortcutsOpen) set({ shortcutsOpen });
    },
    registerCanvas: (handler) => {
      canvas = handler;
      return () => {
        if (canvas === handler) canvas = null;
      };
    },
    runCanvasCommand: (command) => canvas?.(command),
  }));
}

/** Preview and "hide chrome" both put the panels away; the widths are kept. */
export function selectPanelsHidden(state: EditorState): { left: boolean; right: boolean } {
  const hidden = state.mode === 'preview' || state.chromeHidden;
  return { left: hidden, right: hidden };
}

/** The band stays in Preview so there is a way back to Design. */
export function selectModeBandHidden(state: EditorState): boolean {
  return state.chromeHidden && state.mode === 'design';
}

export function selectCover(state: EditorState): PanelCover {
  return panelCover(state.panels, selectPanelsHidden(state));
}

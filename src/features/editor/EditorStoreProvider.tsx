'use client';

import { createContext, use, useState, type ReactNode } from 'react';
import type { StoreApi } from 'zustand';
import { useStore } from 'zustand';
import { createEditorStore, type EditorState, type EditorStore } from './store';

const EditorStoreContext = createContext<StoreApi<EditorStore> | null>(null);

interface EditorStoreProviderProps {
  initial: Partial<EditorState> & Pick<EditorState, 'currentPageId'>;
  children: ReactNode;
}

/** One store per mounted editor, so tests and server renders never share state. */
export function EditorStoreProvider({ initial, children }: EditorStoreProviderProps) {
  const [store] = useState(() => createEditorStore(initial));
  return <EditorStoreContext value={store}>{children}</EditorStoreContext>;
}

export function useEditorStoreApi(): StoreApi<EditorStore> {
  const store = use(EditorStoreContext);
  if (store === null) throw new Error('useEditor needs an EditorStoreProvider above it.');
  return store;
}

export function useEditor<T>(selector: (state: EditorStore) => T): T {
  return useStore(useEditorStoreApi(), selector);
}

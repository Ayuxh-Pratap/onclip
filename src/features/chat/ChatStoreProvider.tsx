'use client';

import { createContext, use, useState, type ReactNode } from 'react';
import type { StoreApi } from 'zustand';
import { useStore } from 'zustand';
import type { EditorSnapshot } from '@/data';
import { createChatStore, type ChatStore } from './store';

const ChatStoreContext = createContext<StoreApi<ChatStore> | null>(null);

interface ChatStoreProviderProps {
  snapshot: Pick<EditorSnapshot, 'transcript' | 'models' | 'selection' | 'usage'>;
  children: ReactNode;
}

export function ChatStoreProvider({ snapshot, children }: ChatStoreProviderProps) {
  const [store] = useState(() => createChatStore(snapshot));
  return <ChatStoreContext value={store}>{children}</ChatStoreContext>;
}

export function useChat<T>(selector: (state: ChatStore) => T): T {
  const store = use(ChatStoreContext);
  if (store === null) throw new Error('useChat needs a ChatStoreProvider above it.');
  return useStore(store, selector);
}

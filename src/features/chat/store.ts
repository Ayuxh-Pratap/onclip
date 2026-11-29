import { createStore, type StoreApi } from 'zustand/vanilla';
import type { EditorSnapshot, ModelOption, ModelSelection, TranscriptMessage, Usage } from '@/data';

export interface ChatState {
  transcript: TranscriptMessage[];
  models: ModelOption[];
  selection: ModelSelection;
  usage: Usage;
  /** What is typed in the composer and not yet sent. */
  draft: string;
}

export interface ChatActions {
  setDraft: (draft: string) => void;
  appendMessage: (message: TranscriptMessage) => void;
  clear: () => void;
  setSelection: (selection: ModelSelection) => void;
  canSend: () => boolean;
}

export type ChatStore = ChatState & ChatActions;

type ChatSeed = Pick<EditorSnapshot, 'transcript' | 'models' | 'selection' | 'usage'>;

export function createChatStore(seed: ChatSeed): StoreApi<ChatStore> {
  return createStore<ChatStore>()((set, get) => ({
    transcript: seed.transcript,
    models: seed.models,
    selection: seed.selection,
    usage: seed.usage,
    draft: '',

    setDraft: (draft) => set({ draft }),
    appendMessage: (message) => {
      if (get().transcript.some((existing) => existing.id === message.id)) return;
      set({ transcript: [...get().transcript, message] });
    },
    clear: () => set({ transcript: [], draft: '' }),
    setSelection: (selection) => set({ selection }),
    canSend: () => get().draft.trim() !== '',
  }));
}

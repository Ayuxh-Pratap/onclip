import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { StoreApi } from 'zustand';
import { createMemoryDataSource } from '@/data/memory/memory-data-source';
import { createSeedSnapshot } from '@/data/memory/seed';
import { DataSourceProvider } from '@/data/DataSourceProvider';
import type { EditorDataSource, EditorSnapshot } from '@/data';
import { ChatStoreProvider } from '@/features/chat/ChatStoreProvider';
import { EditorStoreProvider, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import type { EditorState, EditorStore } from '@/features/editor/store';

interface Options {
  snapshot?: EditorSnapshot;
  editor?: Partial<EditorState>;
  source?: EditorDataSource;
}

interface Rendered extends RenderResult {
  user: UserEvent;
  snapshot: EditorSnapshot;
  source: EditorDataSource;
  /** The editor store the rendered tree uses. */
  editor: StoreApi<EditorStore>;
}

/** Renders a piece of the editor inside the providers it needs, with a fresh store and data. */
export function renderEditor(ui: ReactNode, options: Options = {}): Rendered {
  const snapshot = options.snapshot ?? createSeedSnapshot();
  const source = options.source ?? createMemoryDataSource(snapshot);
  const captured: { store?: StoreApi<EditorStore> } = {};

  function Capture() {
    captured.store = useEditorStoreApi();
    return null;
  }

  const result = render(
    <DataSourceProvider initial={snapshot} source={source}>
      <EditorStoreProvider initial={{ currentPageId: snapshot.currentPageId, ...options.editor }}>
        <ChatStoreProvider snapshot={snapshot}>
          <Capture />
          {ui}
        </ChatStoreProvider>
      </EditorStoreProvider>
    </DataSourceProvider>,
  );
  if (captured.store === undefined) throw new Error('The editor store did not mount.');
  return { ...result, user: userEvent.setup(), snapshot, source, editor: captured.store };
}

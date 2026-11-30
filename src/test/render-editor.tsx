import { render, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { StoreApi } from 'zustand';
import { createMemoryDataSource } from '@/data/memory/memory-data-source';
import { createSeedSnapshot } from '@/data/memory/seed';
import { DataSourceProvider } from '@/data/DataSourceProvider';
import type { EditorDataSource, EditorSnapshot } from '@/data';
import { AgentBridgeProvider } from '@/features/agent/AgentBridgeProvider';
import { ChatStoreProvider } from '@/features/chat/ChatStoreProvider';
import { EditorStoreProvider, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import type { EditorState, EditorStore } from '@/features/editor/store';
import type { TimelineStore } from '@/features/timeline/store';
import { TimelineProvider, useTimelineStoreApi } from '@/features/timeline/TimelineProvider';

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
  /** The timeline store the rendered tree uses. */
  timeline: StoreApi<TimelineStore>;
}

/** Renders a piece of the editor inside the providers it needs, with a fresh store and data. */
export function renderEditor(ui: ReactNode, options: Options = {}): Rendered {
  const snapshot = options.snapshot ?? createSeedSnapshot();
  const source = options.source ?? createMemoryDataSource(snapshot);
  const captured: { store?: StoreApi<EditorStore>; timeline?: StoreApi<TimelineStore> } = {};

  function Capture() {
    captured.store = useEditorStoreApi();
    captured.timeline = useTimelineStoreApi();
    return null;
  }

  const result = render(
    <DataSourceProvider initial={snapshot} source={source}>
      <AgentBridgeProvider>
        <EditorStoreProvider initial={{ currentPageId: snapshot.currentPageId, ...options.editor }}>
          <TimelineProvider video={snapshot.video}>
            <ChatStoreProvider snapshot={snapshot}>
              <Capture />
              {ui}
            </ChatStoreProvider>
          </TimelineProvider>
        </EditorStoreProvider>
      </AgentBridgeProvider>
    </DataSourceProvider>,
  );
  if (captured.store === undefined || captured.timeline === undefined) {
    throw new Error('The editor stores did not mount.');
  }
  return {
    ...result,
    user: userEvent.setup(),
    snapshot,
    source,
    editor: captured.store,
    timeline: captured.timeline,
  };
}

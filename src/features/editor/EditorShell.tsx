'use client';

import type { ReactNode } from 'react';
import { DataSourceProvider } from '@/data/DataSourceProvider';
import type { EditorSnapshot } from '@/data';
import { AgentBridgeProvider } from '@/features/agent/AgentBridgeProvider';
import { ChatPanel } from '@/features/chat/ChatPanel';
import { ChatStoreProvider } from '@/features/chat/ChatStoreProvider';
import { LeftPanel } from '@/features/left-panel/LeftPanel';
import { Player } from '@/features/player/Player';
import { Rail } from '@/features/rail/Rail';
import { Dock } from '@/features/timeline/Dock';
import { TimelineProvider } from '@/features/timeline/TimelineProvider';
import { usePlayback } from '@/features/timeline/usePlayback';
import { ExportDialog } from '@/features/export/ExportDialog';
import { EditorShortcuts } from './EditorShortcuts';
import { EditorStoreProvider, useEditor } from './EditorStoreProvider';
import { ModeBand } from './ModeSwitch';
import { ShortcutsDialog } from './ShortcutsDialog';
import { SidePanels } from './SidePanels';
import { selectCover } from './store';

/**
 * The editor: a full-window ground with the player in the part the panels leave uncovered, the
 * rail and the left panel on one side, the chat on the other, and the timeline docked along the
 * bottom between them.
 */
export function EditorShell({ snapshot }: { snapshot: EditorSnapshot }) {
  return (
    <DataSourceProvider initial={snapshot}>
      <AgentBridgeProvider>
        <EditorStoreProvider initial={{ currentPageId: snapshot.currentPageId }}>
          <TimelineProvider video={snapshot.video}>
            <EditorShortcuts />
            <Playback />
            <div className="fixed inset-0 overflow-hidden bg-ground">
              <main aria-label="Editor" className="absolute inset-0 z-(--layer-canvas)">
                <Player projectName={snapshot.project.name} />
                <ModeBand />
              </main>
              <SidePanels
                start={
                  <>
                    <Rail />
                    <AboveDock side="start">
                      <LeftPanel project={snapshot.project} />
                    </AboveDock>
                  </>
                }
                end={
                  <ChatStoreProvider snapshot={snapshot}>
                    <AboveDock side="end">
                      <ChatPanel />
                    </AboveDock>
                  </ChatStoreProvider>
                }
              />
              <Dock />
              <ShortcutsDialog />
              <ExportDialog projectName={snapshot.project.name} />
            </div>
          </TimelineProvider>
        </EditorStoreProvider>
      </AgentBridgeProvider>
    </DataSourceProvider>
  );
}

function Playback() {
  usePlayback();
  return null;
}

/**
 * A side panel stops where the timeline begins when the timeline runs under it: the left panel
 * unless the timeline sits between the panels, the chat only when it runs full width. The rail
 * always runs the full height.
 */
function AboveDock({ side, children }: { side: 'start' | 'end'; children: ReactNode }) {
  const covered = useEditor((state) => selectCover(state).bottom);
  const under = useEditor((state) =>
    side === 'start' ? state.dockSpan !== 'between' : state.dockSpan === 'full',
  );
  const bottom = under ? covered : 0;
  // `*:min-h-0`: the panel inside may not grow past it, so one that scrolls keeps its height.
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col *:min-h-0"
      style={{ paddingBottom: bottom }}
    >
      {children}
    </div>
  );
}

'use client';

import { DataSourceProvider } from '@/data/DataSourceProvider';
import type { EditorSnapshot } from '@/data';
import { ChatPanel } from '@/features/chat/ChatPanel';
import { ChatStoreProvider } from '@/features/chat/ChatStoreProvider';
import { Canvas } from '@/features/canvas/Canvas';
import { ModeBand } from '@/features/canvas/ModeSwitch';
import { ToolbarDock } from '@/features/canvas/Toolbar';
import { LeftPanel } from '@/features/left-panel/LeftPanel';
import { Rail } from '@/features/rail/Rail';
import styles from './EditorShell.module.css';
import { EditorShortcuts } from './EditorShortcuts';
import { EditorStoreProvider } from './EditorStoreProvider';
import { ShortcutsDialog } from './ShortcutsDialog';
import { SidePanels } from './SidePanels';

/** The editor: a full-window canvas with the rail, the panels and the floating controls over it. */
export function EditorShell({ snapshot }: { snapshot: EditorSnapshot }) {
  return (
    <DataSourceProvider initial={snapshot}>
      <EditorStoreProvider initial={{ currentPageId: snapshot.currentPageId }}>
        <EditorShortcuts />
        <div className={styles.shell}>
          <main aria-label="Editor" className={styles.canvasRegion}>
            <Canvas frames={snapshot.frames} />
            <ModeBand />
            <ToolbarDock />
          </main>
          <SidePanels
            start={
              <>
                <Rail />
                <LeftPanel
                  project={snapshot.project}
                  pages={snapshot.pages}
                  frames={snapshot.frames}
                  artifacts={snapshot.artifacts}
                />
              </>
            }
            end={
              <ChatStoreProvider snapshot={snapshot}>
                <ChatPanel />
              </ChatStoreProvider>
            }
          />
          <ShortcutsDialog />
        </div>
      </EditorStoreProvider>
    </DataSourceProvider>
  );
}

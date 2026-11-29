'use client';

import { IconButton } from '@/components/ui/button';
import { useDataSource } from '@/data/DataSourceProvider';
import { useChat } from './ChatStoreProvider';
import { Composer } from './Composer';
import { Transcript } from './Transcript';

/** The chat panel: a header, the conversation, and the composer. */
export function ChatPanel() {
  const source = useDataSource();
  const clear = useChat((state) => state.clear);

  return (
    <div className="flex min-w-0 flex-1 flex-col border-s-(length:--spacing-border) border-border bg-panel">
      <header className="flex h-panel-header flex-none items-center justify-between border-b-(length:--spacing-border) border-border px-2 py-0">
        <IconButton label="Agent sound" icon="bell" size="md" tipSide="bottom" unavailable />
        <IconButton
          label="New chat"
          icon="add"
          size="md"
          tipSide="bottom"
          onClick={async () => {
            await source.clearTranscript();
            clear();
          }}
        />
      </header>
      <Transcript />
      <Composer />
    </div>
  );
}

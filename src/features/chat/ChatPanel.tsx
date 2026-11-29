'use client';

import { useDataSource } from '@/data/DataSourceProvider';
import { IconButton } from '@/design-system/ui/IconButton';
import styles from './Chat.module.css';
import { useChat } from './ChatStoreProvider';
import { Composer } from './Composer';
import { Transcript } from './Transcript';

/** The chat panel: a header, the conversation, and the composer. */
export function ChatPanel() {
  const source = useDataSource();
  const clear = useChat((state) => state.clear);

  return (
    <div className={styles.panel}>
      <header className={styles.header}>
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

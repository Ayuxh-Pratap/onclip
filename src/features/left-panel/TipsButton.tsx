'use client';

import { Button } from '@ui-sdk/react/button';
import { Icon } from '@/design-system/icons';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import styles from './LeftPanel.module.css';

/** Opens the list of keyboard shortcuts. */
export function TipsButton() {
  const setShortcutsOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Button className={styles.tips} onClick={() => setShortcutsOpen(true)}>
      <span className={styles.tipsIcon}>
        <Icon name="tips" size="md" />
      </span>
      Tips
    </Button>
  );
}

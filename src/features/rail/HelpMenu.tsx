'use client';

import { Icon } from '@/design-system/icons';
import { Menu, MenuRow, MenuSurface, MenuTrigger } from '@/design-system/ui/Menu';
import { Tip } from '@/design-system/ui/Tip';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import styles from './Rail.module.css';

/** Help. Keyboard shortcuts opens the list; the links have nowhere to go yet and are disabled. */
export function HelpMenu() {
  const setShortcutsOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Menu
      onAction={(value) => {
        if (value === 'shortcuts') setShortcutsOpen(true);
      }}
    >
      <Tip label="Help" side="right">
        <MenuTrigger aria-label="Help" className={styles.trigger}>
          <Icon name="help" />
        </MenuTrigger>
      </Tip>
      <MenuSurface aria-label="Help menu" side="right" align="end" sideOffset={0}>
        <MenuRow disabled>Help center</MenuRow>
        <MenuRow disabled>Report an issue</MenuRow>
        <MenuRow disabled>Request a feature</MenuRow>
        <MenuRow value="shortcuts">Keyboard shortcuts</MenuRow>
        <MenuRow disabled>Introduction</MenuRow>
      </MenuSurface>
    </Menu>
  );
}

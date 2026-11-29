'use client';

import { Icon } from '@/components/ui/icon';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { Tooltip } from '@/components/ui/tooltip';
import { useEditor } from '@/features/editor/EditorStoreProvider';

/** Help. Keyboard shortcuts opens the list; the links have nowhere to go yet and are disabled. */
export function HelpMenu() {
  const setShortcutsOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Menu
      onAction={(value) => {
        if (value === 'shortcuts') setShortcutsOpen(true);
      }}
    >
      <Tooltip label="Help" side="right">
        <MenuTrigger aria-label="Help" size="lg">
          <Icon name="help" />
        </MenuTrigger>
      </Tooltip>
      <MenuContent side="right" align="end" sideOffset={0}>
        <MenuItem disabled>Help center</MenuItem>
        <MenuItem disabled>Report an issue</MenuItem>
        <MenuItem disabled>Request a feature</MenuItem>
        <MenuItem value="shortcuts">Keyboard shortcuts</MenuItem>
        <MenuItem disabled>Introduction</MenuItem>
      </MenuContent>
    </Menu>
  );
}

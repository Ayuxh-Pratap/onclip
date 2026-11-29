'use client';

import { Mark } from '@/components/ui/icon';
import {
  Menu,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  MenuContent,
  MenuTrigger,
} from '@/components/ui/menu';
import { Tooltip } from '@/components/ui/tooltip';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { CanvasCommand } from '@/features/editor/store';
import { PRODUCT_NAME } from '@/lib/product';

const VIEW_ITEMS: readonly { command: CanvasCommand; label: string }[] = [
  { command: 'zoom-actual', label: 'Actual Size' },
  { command: 'zoom-in', label: 'Zoom In' },
  { command: 'zoom-out', label: 'Zoom Out' },
  { command: 'zoom-fit', label: 'Zoom to Fit (Shift+1)' },
  { command: 'zoom-selection', label: 'Zoom to Selection (Shift+2)' },
];

/**
 * The main menu. View drives the canvas camera. The other items belong to features that are
 * out of scope (settings, tabs, undo, the desktop shell) and are disabled, not faked.
 */
export function LogoMenu() {
  const runCanvasCommand = useEditor((state) => state.runCanvasCommand);

  return (
    <Menu onAction={(value) => runCanvasCommand(value as CanvasCommand)}>
      <Tooltip label="Main Menu" side="right">
        <MenuTrigger aria-label={PRODUCT_NAME} size="lg">
          <Mark />
        </MenuTrigger>
      </Tooltip>
      <MenuContent side="right" align="start" sideOffset={0}>
        <MenuItem disabled shortcut="mod+,">
          Settings
        </MenuItem>
        <MenuItem disabled>Check for Updates…</MenuItem>
        <MenuSeparator />
        <MenuSub>
          <MenuSubTrigger>File</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem disabled>New Tab</MenuItem>
            <MenuItem disabled>Close Tab</MenuItem>
            <MenuItem disabled>Reopen Closed Tab</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger>Edit</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem disabled>Undo</MenuItem>
            <MenuItem disabled>Redo</MenuItem>
          </MenuSubContent>
        </MenuSub>
        <MenuSub>
          <MenuSubTrigger>View</MenuSubTrigger>
          <MenuSubContent>
            {VIEW_ITEMS.map(({ command, label }) => (
              <MenuItem key={command} value={command}>
                {label}
              </MenuItem>
            ))}
          </MenuSubContent>
        </MenuSub>
        <MenuSeparator />
        <MenuItem disabled>Reset {PRODUCT_NAME}…</MenuItem>
        <MenuItem disabled shortcut="mod+q">
          Quit {PRODUCT_NAME}
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

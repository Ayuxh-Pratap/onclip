'use client';

import { Mark } from '@/design-system/icons';
import {
  Menu,
  MenuRow,
  MenuRule,
  MenuSub,
  MenuSubRow,
  MenuSubSurface,
  MenuSurface,
  MenuTrigger,
} from '@/design-system/ui/Menu';
import { Tip } from '@/design-system/ui/Tip';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { CanvasCommand } from '@/features/editor/store';
import { PRODUCT_NAME } from '@/lib/product';
import styles from './Rail.module.css';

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
      <Tip label="Main Menu" side="right">
        <MenuTrigger aria-label={PRODUCT_NAME} className={styles.trigger}>
          <Mark />
        </MenuTrigger>
      </Tip>
      <MenuSurface aria-label={`${PRODUCT_NAME} menu`} side="right" align="start" sideOffset={0}>
        <MenuRow disabled shortcut="mod+,">
          Settings
        </MenuRow>
        <MenuRow disabled>Check for Updates…</MenuRow>
        <MenuRule />
        <MenuSub>
          <MenuSubRow>File</MenuSubRow>
          <MenuSubSurface>
            <MenuRow disabled>New Tab</MenuRow>
            <MenuRow disabled>Close Tab</MenuRow>
            <MenuRow disabled>Reopen Closed Tab</MenuRow>
          </MenuSubSurface>
        </MenuSub>
        <MenuSub>
          <MenuSubRow>Edit</MenuSubRow>
          <MenuSubSurface>
            <MenuRow disabled>Undo</MenuRow>
            <MenuRow disabled>Redo</MenuRow>
          </MenuSubSurface>
        </MenuSub>
        <MenuSub>
          <MenuSubRow>View</MenuSubRow>
          <MenuSubSurface>
            {VIEW_ITEMS.map(({ command, label }) => (
              <MenuRow key={command} value={command}>
                {label}
              </MenuRow>
            ))}
          </MenuSubSurface>
        </MenuSub>
        <MenuRule />
        <MenuRow disabled>Reset {PRODUCT_NAME}…</MenuRow>
        <MenuRow disabled shortcut="mod+q">
          Quit {PRODUCT_NAME}
        </MenuRow>
      </MenuSurface>
    </Menu>
  );
}

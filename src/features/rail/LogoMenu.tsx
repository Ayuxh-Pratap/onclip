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
import { useTimelineActions } from '@/features/timeline/TimelineProvider';
import { PRODUCT_NAME } from '@/lib/product';

type ViewCommand = 'zoom-in' | 'zoom-out' | 'zoom-fit';

const VIEW_ITEMS: readonly { command: ViewCommand; label: string }[] = [
  { command: 'zoom-in', label: 'Zoom In' },
  { command: 'zoom-out', label: 'Zoom Out' },
  { command: 'zoom-fit', label: 'Fit Timeline' },
];

/**
 * The main menu. View zooms the timeline. The other items belong to features that are
 * out of scope (settings, tabs, undo, the desktop shell) and are disabled, not faked.
 */
export function LogoMenu() {
  const actions = useTimelineActions();
  const run: Record<ViewCommand, () => void> = {
    'zoom-in': actions.zoomIn,
    'zoom-out': actions.zoomOut,
    'zoom-fit': actions.fit,
  };

  return (
    <Menu onAction={(value) => run[value as ViewCommand]?.()}>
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

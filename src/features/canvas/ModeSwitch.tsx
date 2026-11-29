'use client';

import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { Icon, type IconName } from '@/design-system/icons';
import { Tip } from '@/design-system/ui/Tip';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { shortcutKeys, type ShortcutId } from '@/features/editor/shortcuts';
import type { EditorMode } from '@/features/editor/store';
import { MODE_SWITCH_ATTRIBUTE } from '@/features/editor/useSwitchClearance';
import styles from './Canvas.module.css';

const MODES: readonly { mode: EditorMode; label: string; icon: IconName; shortcut: ShortcutId }[] =
  [
    { mode: 'design', label: 'Design', icon: 'design', shortcut: 'mode.design' },
    { mode: 'preview', label: 'Preview', icon: 'preview', shortcut: 'mode.preview' },
  ];

/**
 * The band across the top of the canvas with the Design/Preview switch at its centre. The side
 * panels measure the switch and stay clear of it.
 */
export function ModeBand() {
  const mode = useEditor((state) => state.mode);
  const setMode = useEditor((state) => state.setMode);
  const hidden = useEditor((state) => state.chromeHidden && state.mode === 'design');

  return (
    <>
      <div className={styles.bandGround} hidden={hidden} />
      <div className={styles.band} hidden={hidden}>
        <SegmentedControl
          aria-label="Editor mode"
          value={mode}
          onValueChange={(next) => {
            if (next !== null) setMode(next);
          }}
          className={styles.switch}
          {...{ [MODE_SWITCH_ATTRIBUTE]: '' }}
        >
          {MODES.map(({ mode: value, label, icon, shortcut }) => (
            <Tip key={value} label={label} side="bottom" shortcut={shortcutKeys(shortcut)}>
              <SegmentedControlItem value={value} className={styles.option}>
                <Icon name={icon} size="md" />
                {label}
              </SegmentedControlItem>
            </Tip>
          ))}
        </SegmentedControl>
      </div>
    </>
  );
}

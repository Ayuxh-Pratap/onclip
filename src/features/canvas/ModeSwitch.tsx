'use client';

import { Icon, type IconName } from '@/components/ui/icon';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import { Tooltip } from '@/components/ui/tooltip';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { shortcutKeys, type ShortcutId } from '@/features/editor/shortcuts';
import type { EditorMode } from '@/features/editor/store';
import { MODE_SWITCH_ATTRIBUTE } from '@/features/editor/useSwitchClearance';
import { cn } from '@/lib/cn';

const MODES: readonly { mode: EditorMode; label: string; icon: IconName; shortcut: ShortcutId }[] =
  [
    { mode: 'design', label: 'Design', icon: 'design', shortcut: 'mode.design' },
    { mode: 'preview', label: 'Preview', icon: 'preview', shortcut: 'mode.preview' },
  ];

const BAND = 'absolute inset-x-0 top-0 h-mode-band';

/** An option is as tall as the band, with a bar along its top while it is chosen. */
const OPTION = cn(
  'relative flex h-mode-band items-start justify-center gap-2 px-2-5 pb-0 text-body-strong',
  // The label sits a fixed distance under the bar, not at the band's centre.
  'pt-[calc(var(--spacing-bar)+var(--spacing-4))]',
  '[&>svg]:mt-[calc((var(--text-body--line-height)-var(--spacing-icon-md))/2)]',
  "before:absolute before:inset-x-0 before:top-0 before:h-bar before:bg-text-primary before:content-['']",
  'before:opacity-(--opacity-hidden) before:transition-opacity before:motion-state-change',
  'data-checked:before:opacity-100 motion-reduce:before:transition-none',
);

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
      {/* The band's ground is its own element: frames pass under it and the switch sits on top. */}
      <div className={cn(BAND, 'z-(--layer-band-ground) bg-ground')} hidden={hidden} />
      <div
        className={cn(BAND, 'pointer-events-none z-(--layer-band) flex justify-center')}
        hidden={hidden}
      >
        <SegmentedControl
          aria-label="Editor mode"
          value={mode}
          onValueChange={(next) => {
            if (next !== null) setMode(next);
          }}
          className="pointer-events-auto items-stretch gap-4"
          {...{ [MODE_SWITCH_ATTRIBUTE]: '' }}
        >
          {MODES.map(({ mode: value, label, icon, shortcut }) => (
            <Tooltip key={value} label={label} side="bottom" shortcut={shortcutKeys(shortcut)}>
              <SegmentedControlItem value={value} className={OPTION}>
                <Icon name={icon} size="md" />
                {label}
              </SegmentedControlItem>
            </Tooltip>
          ))}
        </SegmentedControl>
      </div>
    </>
  );
}

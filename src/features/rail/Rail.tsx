'use client';

import { Icon, type IconName } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { Toggle, ToggleGroup } from '@/components/ui/toggle';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { LeftView } from '@/features/editor/store';
import { HelpMenu } from './HelpMenu';
import { LogoMenu } from './LogoMenu';

const VIEWS: readonly { view: LeftView; label: string; icon: IconName }[] = [
  { view: 'files', label: 'Files', icon: 'files' },
  { view: 'artifacts', label: 'Artifacts', icon: 'artifacts' },
];

/** The icon rail: the main menu, the left panel's views, and Help. */
export function Rail() {
  const leftView = useEditor((state) => state.leftView);
  const setLeftView = useEditor((state) => state.setLeftView);

  return (
    <nav
      aria-label="Panel rail"
      className="flex w-rail flex-none flex-col items-center gap-2 border-e-(length:--spacing-border) border-border bg-panel pb-4"
    >
      <div className="flex flex-col items-center gap-2 pt-2-5">
        <LogoMenu />
        <Separator className="w-6" />
      </div>
      <ToggleGroup
        aria-label="Left panel view"
        orientation="vertical"
        className="flex flex-col items-stretch gap-1"
        value={[leftView]}
        // One of the two views is always shown: pressing the current one keeps it.
        deselectable={false}
        onValueChange={(value) => {
          const next = VIEWS.find((item) => item.view === value[0]);
          if (next !== undefined) setLeftView(next.view);
        }}
      >
        {VIEWS.map(({ view, label, icon }) => (
          <div key={view} className="flex flex-col items-center gap-1 py-1">
            <Toggle value={view} aria-label={label} variant="ghost" size="lg" className="peer">
              <Icon name={icon} />
            </Toggle>
            <span
              aria-hidden="true"
              className="text-caption text-text-secondary peer-data-pressed:text-text-primary"
            >
              {label}
            </span>
          </div>
        ))}
      </ToggleGroup>
      <div className="mt-auto">
        <HelpMenu />
      </div>
    </nav>
  );
}

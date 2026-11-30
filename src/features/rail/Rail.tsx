'use client';

import { Icon } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { Toggle, ToggleGroup } from '@/components/ui/toggle';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { LEFT_VIEWS } from '@/features/editor/store';
import { VIEW_ICONS, VIEW_NAMES } from '@/features/left-panel/views';
import { HelpMenu } from './HelpMenu';
import { LogoMenu } from './LogoMenu';

/** The icon rail: the main menu, the left panel's six views, and Help. */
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
        className="flex flex-col items-stretch gap-0-5"
        value={[leftView]}
        // One view is always shown: pressing the current one keeps it.
        deselectable={false}
        onValueChange={(value) => {
          const next = LEFT_VIEWS.find((view) => view === value[0]);
          if (next !== undefined) setLeftView(next);
        }}
      >
        {LEFT_VIEWS.map((view) => (
          <div key={view} className="flex flex-col items-center gap-0-5 py-0-5">
            <Toggle
              value={view}
              aria-label={VIEW_NAMES[view]}
              variant="ghost"
              size="lg"
              className="peer"
              // The view already chosen does not change the group, but a press still leaves Inspect.
              onClick={() => setLeftView(view)}
            >
              <Icon name={VIEW_ICONS[view]} />
            </Toggle>
            <span
              aria-hidden="true"
              className="text-caption text-text-secondary peer-data-pressed:text-text-primary"
            >
              {VIEW_NAMES[view]}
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

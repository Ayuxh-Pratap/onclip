'use client';

import { Separator } from '@ui-sdk/react/separator';
import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle';
import { Icon, type IconName } from '@/design-system/icons';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { LeftView } from '@/features/editor/store';
import { HelpMenu } from './HelpMenu';
import { LogoMenu } from './LogoMenu';
import styles from './Rail.module.css';

const VIEWS: readonly { view: LeftView; label: string; icon: IconName }[] = [
  { view: 'files', label: 'Files', icon: 'files' },
  { view: 'artifacts', label: 'Artifacts', icon: 'artifacts' },
];

/** The icon rail: the main menu, the left panel's views, and Help. */
export function Rail() {
  const leftView = useEditor((state) => state.leftView);
  const setLeftView = useEditor((state) => state.setLeftView);

  return (
    <nav aria-label="Panel rail" className={styles.rail}>
      <div className={styles.head}>
        <LogoMenu />
        <Separator className={styles.rule} />
      </div>
      <ToggleGroup
        aria-label="Left panel view"
        orientation="vertical"
        className={styles.views}
        value={[leftView]}
        // One of the two views is always shown: pressing the current one keeps it.
        deselectable={false}
        onValueChange={(value) => {
          const next = VIEWS.find((item) => item.view === value[0]);
          if (next !== undefined) setLeftView(next.view);
        }}
      >
        {VIEWS.map(({ view, label, icon }) => (
          <div key={view} className={styles.view}>
            <Toggle value={view} aria-label={label} className={styles.viewButton}>
              <Icon name={icon} />
            </Toggle>
            <span aria-hidden="true" className={styles.caption}>
              {label}
            </span>
          </div>
        ))}
      </ToggleGroup>
      <div className={styles.foot}>
        <HelpMenu />
      </div>
    </nav>
  );
}

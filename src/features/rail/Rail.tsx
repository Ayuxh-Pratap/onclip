'use client';

import { Separator } from '@ui-sdk/react/separator';
import { Toggle } from '@ui-sdk/react/toggle';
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
      <div role="group" aria-label="Left panel view" className={styles.views}>
        {VIEWS.map(({ view, label, icon }) => (
          <div key={view} className={styles.view}>
            <Toggle
              aria-label={label}
              pressed={leftView === view}
              // Pressing the current view keeps it: one of the two is always shown.
              onPressedChange={() => setLeftView(view)}
              className={styles.viewButton}
            >
              <Icon name={icon} />
            </Toggle>
            <span aria-hidden="true" className={styles.caption}>
              {label}
            </span>
          </div>
        ))}
      </div>
      <div className={styles.foot}>
        <HelpMenu />
      </div>
    </nav>
  );
}

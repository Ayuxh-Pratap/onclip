'use client';

import { Button } from '@ui-sdk/react/button';
import type { Project } from '@/data';
import { Icon } from '@/design-system/icons';
import { Tip } from '@/design-system/ui/Tip';
import styles from './LeftPanel.module.css';

export function ProjectHeader({ project }: { project: Project }) {
  return (
    <header className={styles.header}>
      <h1 className={styles.name}>{project.name}</h1>
      <Tip
        side="bottom"
        label={`A copy of ${project.sourceName}. Your folder stays as it is. Edits are saved on this branch.`}
      >
        <Button
          disabled
          focusableWhenDisabled
          data-unavailable=""
          aria-label={`Branch ${project.branch}`}
          className={styles.branch}
        >
          <Icon name="branch" size="xs" />
          <span className={styles.branchName}>{project.branch}</span>
        </Button>
      </Tip>
    </header>
  );
}

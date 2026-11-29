'use client';

import type { Artifact, CanvasFrame, Page, Project } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { ArtifactsView } from './ArtifactsView';
import styles from './LeftPanel.module.css';
import { ProjectHeader } from './ProjectHeader';
import { Sections } from './Sections';
import { TipsButton } from './TipsButton';

interface LeftPanelProps {
  project: Project;
  pages: Page[];
  frames: CanvasFrame[];
  artifacts: Artifact[];
}

/** The left panel: the project, then the view the rail has chosen. */
export function LeftPanel({ project, pages, frames, artifacts }: LeftPanelProps) {
  const view = useEditor((state) => state.leftView);

  return (
    <div className={styles.panel} data-view={view}>
      <ProjectHeader project={project} />
      <div className={styles.body}>
        {view === 'files' ? (
          <Sections pages={pages} frames={frames} />
        ) : (
          <ArtifactsView artifacts={artifacts} />
        )}
      </div>
      <div className={styles.foot}>
        <TipsButton />
      </div>
    </div>
  );
}

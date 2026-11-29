'use client';

import type { Artifact, CanvasFrame, Page, Project } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { ArtifactsView } from './ArtifactsView';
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
    <div
      className="flex min-w-0 flex-1 flex-col border-e-(length:--spacing-border) border-border bg-panel"
      data-view={view}
    >
      <ProjectHeader project={project} />
      <div className="flex min-h-0 flex-1 flex-col">
        {view === 'files' ? (
          <Sections pages={pages} frames={frames} />
        ) : (
          <ArtifactsView artifacts={artifacts} />
        )}
      </div>
      <div className="flex-none px-3 pt-3 pb-2">
        <TipsButton />
      </div>
    </div>
  );
}

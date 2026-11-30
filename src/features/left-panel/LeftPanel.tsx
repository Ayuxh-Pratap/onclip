'use client';

import { useEffect } from 'react';
import {
  ScrollArea,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@/components/ui/scroll-area';
import type { Project } from '@/data';
import { useEditor, useEditorStoreApi } from '@/features/editor/EditorStoreProvider';
import { useTimeline } from '@/features/timeline/TimelineProvider';
import { CaptionsView } from './CaptionsView';
import { Inspect } from './Inspect';
import { MediaView } from './MediaView';
import { ProjectHeader } from './ProjectHeader';
import { TrackView } from './TrackView';
import { VIEW_NAMES } from './views';

/**
 * The left panel, the editor's control panel: the project, then the view the rail has chosen,
 * or, while a clip or a caption is selected, Inspect.
 */
export function LeftPanel({ project }: { project: Project }) {
  const editor = useEditorStoreApi();
  const view = useEditor((state) => state.leftView);
  const inspecting = useEditor((state) => state.inspecting);
  const selection = useTimeline((state) => state.selection);

  // A new selection brings Inspect back.
  useEffect(() => {
    if (selection !== null) editor.getState().setInspecting(true);
  }, [selection, editor]);

  const inspect = inspecting && selection !== null;
  return (
    <div
      className="flex min-w-0 flex-1 flex-col border-e-(length:--spacing-border) border-border bg-panel"
      data-view={inspect ? 'inspect' : view}
    >
      <ProjectHeader project={project} />
      <ScrollArea className="min-h-0 flex-1" aria-label={inspect ? 'Inspect' : VIEW_NAMES[view]}>
        <ScrollAreaViewport className="overflow-y-auto">
          {inspect ? (
            <Inspect selection={selection} />
          ) : view === 'media' ? (
            <MediaView />
          ) : view === 'caption' ? (
            <CaptionsView />
          ) : (
            <TrackView track={view} />
          )}
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation="vertical">
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
      </ScrollArea>
    </div>
  );
}

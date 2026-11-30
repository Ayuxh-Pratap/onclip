'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip } from '@/components/ui/tooltip';
import type { Project } from '@/data';
import { useDataSource } from '@/data/DataSourceProvider';
import { tokens } from '@/design-system/tokens';
import { formatShort, timelineLength } from '@/features/timeline/timeline';
import { useTimeline } from '@/features/timeline/TimelineProvider';

/**
 * The project: its name, which can be typed over, its format ("16:9 · 0:30 · 30 fps"), and
 * Share.
 */
export function ProjectHeader({ project }: { project: Project }) {
  const source = useDataSource();
  const [name, setName] = useState(project.name);
  const [draft, setDraft] = useState<string | null>(null);
  const ratio = useTimeline((state) => state.timeline.ratio);
  const length = useTimeline((state) => timelineLength(state.timeline));
  const fps = useTimeline((state) => state.fps);

  const commit = (): void => {
    if (draft === null) return;
    const next = draft.trim();
    setDraft(null);
    if (next === '' || next === name) return;
    const before = name;
    setName(next);
    // The name goes back if it could not be stored.
    source.renameProject(next).catch(() => setName(before));
  };

  return (
    <header className="flex h-project-header flex-none items-center gap-2 border-b-(length:--spacing-border) border-border ps-4-5 pe-2-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0-5">
        <h1 className="m-0 flex min-w-0 text-body-strong">
          <Input
            aria-label="Project name"
            value={draft ?? name}
            spellCheck={false}
            onValueChange={(value) => setDraft(value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
              if (event.key === 'Escape') {
                event.stopPropagation();
                setDraft(null);
              }
            }}
            className="min-w-0 flex-1 truncate text-body-strong"
          />
        </h1>
        <span
          className="flex items-center gap-1 text-supporting text-text-tertiary tabular-nums"
          aria-label="Format"
        >
          <Icon name="film" size="xs" />
          {`${ratio} · ${formatShort(length)} · ${fps} fps`}
        </span>
      </div>
      <SharePopover />
    </header>
  );
}

/** Share: who can see the video, and its link. The link is not made yet: that comes later. */
function SharePopover() {
  return (
    <Popover>
      <Tooltip label="Share" side="bottom">
        <PopoverTrigger aria-label="Share" variant="ghost" size="md">
          <Icon name="share" size="md" />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={tokens.space['1']}
        aria-label="Share"
        className="flex w-preview flex-col gap-2 p-3"
      >
        <span className="text-label text-text-primary">Share</span>
        <p className="m-0 text-row text-text-tertiary">
          Anyone with the link can watch the video. They cannot edit it.
        </p>
        <div className="flex items-center gap-1-5">
          <span className="flex h-control-md min-w-0 flex-1 items-center gap-1-5 rounded-sm bg-fill-hover px-2 text-row text-text-muted">
            <Icon name="link" size="xs" />
            <span className="truncate">The link is made when you share</span>
          </span>
          <Tooltip label="Links come next" side="bottom">
            <Button unavailable variant="inverse" className="h-control-md rounded-sm px-3">
              Copy link
            </Button>
          </Tooltip>
        </div>
      </PopoverContent>
    </Popover>
  );
}

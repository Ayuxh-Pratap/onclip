'use client';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Tooltip } from '@/components/ui/tooltip';
import type { Project } from '@/data';

export function ProjectHeader({ project }: { project: Project }) {
  return (
    <header className="flex h-project-header flex-none flex-col gap-0-5 border-b-(length:--spacing-border) border-border px-4-5 py-3">
      {/* Clipped along the line only: the header is half a pixel short of two full lines. */}
      <h1 className="m-0 overflow-x-clip overflow-y-visible text-body-strong text-ellipsis whitespace-nowrap">
        {project.name}
      </h1>
      <Tooltip
        side="bottom"
        label={`A copy of ${project.sourceName}. Your folder stays as it is. Edits are saved on this branch.`}
      >
        <Button
          unavailable
          aria-label={`Branch ${project.branch}`}
          className="max-w-full flex-none cursor-default gap-1 self-start text-supporting text-text-secondary opacity-(--opacity-disabled)"
        >
          <Icon name="branch" size="xs" />
          <span className="truncate">{project.branch}</span>
        </Button>
      </Tooltip>
    </header>
  );
}

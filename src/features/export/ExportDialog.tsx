'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { formatTimecode, timelineLength } from '@/features/timeline/timeline';
import { useTimeline } from '@/features/timeline/TimelineProvider';
import { cn } from '@/lib/cn';
import {
  estimateSize,
  EXPORT_FORMATS,
  EXPORT_RESOLUTIONS,
  type ExportFormat,
  type ExportResolution,
} from './export';

const OPTION = cn(
  'px-3 py-1-5 text-body rounded-sm',
  'data-checked:bg-fill-selected data-checked:text-text-primary',
);

/**
 * Export, as a dialog over the dimmed and blurred editor: the format, the resolution, and what
 * the file will be. Rendering is built later, so its Export button is present and does nothing.
 */
export function ExportDialog({ projectName }: { projectName: string }) {
  const open = useEditor((state) => state.exportOpen);
  const setOpen = useEditor((state) => state.setExportOpen);
  const ratio = useTimeline((state) => state.timeline.ratio);
  const fps = useTimeline((state) => state.fps);
  const length = useTimeline((state) => timelineLength(state.timeline));
  const [format, setFormat] = useState<ExportFormat>('MP4');
  const [resolution, setResolution] = useState<ExportResolution>('1080p');

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="w-export-panel gap-4"
        backdropClassName="backdrop-blur-(--spacing-preview-blur)"
      >
        <div className="flex flex-col gap-0-5">
          <DialogTitle>Export</DialogTitle>
          <DialogDescription className="truncate">{projectName}</DialogDescription>
        </div>
        <Option label="Format">
          <SegmentedControl
            aria-label="Format"
            value={format}
            onValueChange={(next) => {
              if (next !== null) setFormat(next as ExportFormat);
            }}
            className="gap-0-5"
          >
            {EXPORT_FORMATS.map((option) => (
              <SegmentedControlItem key={option} value={option} className={OPTION}>
                {option}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Option>
        <Option label="Resolution">
          <SegmentedControl
            aria-label="Resolution"
            value={resolution}
            onValueChange={(next) => {
              if (next !== null) setResolution(next as ExportResolution);
            }}
            className="gap-0-5"
          >
            {EXPORT_RESOLUTIONS.map((option) => (
              <SegmentedControlItem key={option} value={option} className={OPTION}>
                {option}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Option>
        <p className="m-0 text-supporting text-text-tertiary tabular-nums" aria-label="Summary">
          {ratio} · {fps} fps · {formatTimecode(length)} · about {estimateSize(length, resolution)}{' '}
          MB
        </p>
        <div className="flex items-center justify-end gap-2">
          <DialogClose variant="ghost" className="text-text-secondary">
            Cancel
          </DialogClose>
          <Button
            variant="inverse"
            unavailable
            data-agent-confirm="Render and export the whole timeline"
            className="h-control-lg gap-2 rounded-sm px-3"
          >
            <Icon name="download" size="md" />
            Export {format}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Option({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-label text-text-secondary">{label}</span>
      {children}
    </div>
  );
}

'use client';

import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Toggle, ToggleGroup } from '@/components/ui/toggle';
import { Tooltip } from '@/components/ui/tooltip';
import type { MediaKind } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { MediaLayout } from '@/features/editor/store';
import { useTimeline } from '@/features/timeline/TimelineProvider';
import { AssetCard, AssetRow } from './AssetRow';
import { Hint, Section } from './fields';
import { CARD_GRID, LIST_ROWS, SECTION_HEADER_WITH_ACTION, SECTION_TITLE } from './styles';
import { useImport } from './useImport';

const GROUPS: readonly { title: string; kinds: readonly MediaKind[]; empty: string }[] = [
  { title: 'Video', kinds: ['video'], empty: 'No footage yet. Add some with Add.' },
  { title: 'Photos', kinds: ['photo'], empty: 'No photos yet.' },
  { title: 'Audio', kinds: ['voice', 'music'], empty: 'No voiceover or music yet.' },
];

const LAYOUTS: readonly { layout: MediaLayout; label: string; icon: 'list' | 'grid' }[] = [
  { layout: 'list', label: 'List', icon: 'list' },
  { layout: 'grid', label: 'Grid', icon: 'grid' },
];

/**
 * The project's media: footage, photos and audio, as rows or as cards. Add brings in any kind of
 * file (sample files with progress for now); editing goes on while it runs. A press on a file
 * adds it at the playhead, a drag drops it on the timeline.
 */
export function MediaView() {
  const startImport = useImport();
  const importing = useTimeline((state) => state.importing);
  const layout = useEditor((state) => state.mediaLayout);
  const setLayout = useEditor((state) => state.setMediaLayout);

  return (
    <div className="flex flex-col" data-media-layout={layout}>
      <div className={SECTION_HEADER_WITH_ACTION}>
        <h2 className={SECTION_TITLE}>Media</h2>
        <span className="flex items-center gap-1">
          <ToggleGroup
            aria-label="Show the media as"
            className="flex items-center gap-0-5"
            value={[layout]}
            deselectable={false}
            onValueChange={(value) => {
              const next = LAYOUTS.find((item) => item.layout === value[0]);
              if (next !== undefined) setLayout(next.layout);
            }}
          >
            {LAYOUTS.map((item) => (
              <Tooltip key={item.layout} label={item.label}>
                <Toggle value={item.layout} aria-label={item.label} variant="ghost" size="sm">
                  <Icon name={item.icon} size="sm" />
                </Toggle>
              </Tooltip>
            ))}
          </ToggleGroup>
          <Button
            variant="inverse"
            className="h-control-sm gap-1 rounded-sm ps-1-5 pe-2 text-row"
            disabled={importing.length > 0}
            focusableWhenDisabled
            onClick={() => startImport()}
          >
            <Icon name="add" size="sm" />
            Add media
          </Button>
        </span>
      </div>
      {importing.length === 0 ? null : <ImportProgress />}
      {GROUPS.map((group) => (
        <MediaGroup key={group.title} {...group} layout={layout} />
      ))}
    </div>
  );
}

/** The files coming in, each with its progress. */
export function ImportProgress() {
  const importing = useTimeline((state) => state.importing);
  return (
    <Section title="Importing">
      <ul className={LIST_ROWS} aria-label="Files coming in">
        {importing.map((file) => (
          <li key={file.name} className="flex flex-col gap-1 py-1">
            <span className="flex justify-between text-row text-text-secondary">
              <span className="truncate">{file.name}</span>
              <span className="text-text-muted tabular-nums">{file.progress}%</span>
            </span>
            <span
              role="progressbar"
              aria-label={file.name}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={file.progress}
              className="h-progress overflow-hidden rounded-full bg-fill-selected"
            >
              <span className="block h-full bg-primary" style={{ width: `${file.progress}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function MediaGroup({
  title,
  kinds,
  empty,
  layout,
}: {
  title: string;
  kinds: readonly MediaKind[];
  empty: string;
  layout: MediaLayout;
}) {
  const assets = useTimeline(
    useShallow((state) => state.assets.filter((asset) => kinds.includes(asset.kind))),
  );
  return (
    <Section title={title} count={assets.length}>
      {assets.length === 0 ? (
        <Hint>{empty}</Hint>
      ) : (
        <ul className={layout === 'grid' ? CARD_GRID : LIST_ROWS}>
          {assets.map((asset) => (
            <li key={asset.id} className="min-w-0">
              {layout === 'grid' ? <AssetCard asset={asset} /> : <AssetRow asset={asset} />}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

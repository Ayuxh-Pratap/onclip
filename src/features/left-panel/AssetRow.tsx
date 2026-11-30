'use client';

import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import type { MediaAsset, MediaKind } from '@/data';
import { ASSET_DRAG } from '@/features/timeline/drop';
import { formatShort } from '@/features/timeline/timeline';
import { useTimelineActions } from '@/features/timeline/TimelineProvider';
import { cn } from '@/lib/cn';
import { ROW, ROW_META, ROW_NAME } from './styles';

export const KIND_ICON: Record<MediaKind, IconName> = {
  video: 'film',
  voice: 'mic',
  music: 'music',
  photo: 'image',
  element: 'element',
};

/** Where a file goes: on its own track, or laid over the video. */
export type AssetPlace = 'track' | 'overlay';

interface AssetProps {
  asset: MediaAsset;
  where?: AssetPlace;
  /** What the button says; by default "Add NAME at the playhead". */
  label?: string;
  /** Called after the file is added, as a chooser closes. */
  onAdded?: () => void;
  /** How many clips on the timeline use the file; marked when any do. */
  inUse?: number;
}

/** The mark on a file that clips on the timeline use. */
function InUseDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      title="On the timeline"
      className={cn('size-1-5 flex-none rounded-full bg-primary', className)}
    />
  );
}

/** A press adds the file at the playhead; a drag drops it on the timeline where it is let go. */
function useAssetButton({ asset, where = 'track', label, onAdded, inUse = 0 }: AssetProps) {
  const actions = useTimelineActions();
  return {
    'aria-label': label ?? `Add ${asset.name} at the playhead`,
    draggable: true,
    onDragStart: (event: React.DragEvent) => {
      event.dataTransfer.setData(ASSET_DRAG, asset.id);
      event.dataTransfer.effectAllowed = 'copy';
    },
    onClick: (event: React.MouseEvent) => {
      actions.addMedia(asset, where, event.nativeEvent);
      onAdded?.();
    },
    'data-asset': asset.id,
    'data-in-use': inUse > 0 ? String(inUse) : undefined,
  };
}

/** A file from the media as a row: its kind, name and length. */
export function AssetRow(props: AssetProps) {
  const { asset } = props;
  return (
    <Button className={ROW} {...useAssetButton(props)}>
      <Icon name={KIND_ICON[asset.kind]} size="sm" />
      <span className={ROW_NAME}>{asset.name}</span>
      {(props.inUse ?? 0) > 0 ? <InUseDot className="ms-auto" /> : null}
      {asset.length === undefined ? null : (
        <span className={cn(ROW_META, (props.inUse ?? 0) > 0 && 'ms-0')}>
          {formatShort(asset.length)}
        </span>
      )}
    </Button>
  );
}

/**
 * A file from the media as a card: a picture of it, its length on the picture, its name under
 * it. The picture is a placeholder with the file's kind until real media brings thumbnails.
 */
export function AssetCard(props: AssetProps) {
  const { asset } = props;
  return (
    <Button
      className={cn(
        'flex h-auto w-full min-w-0 cursor-pointer flex-col items-stretch gap-1 rounded-sm p-0',
        'bg-transparent text-start text-caption text-text-tertiary',
        'transition-[color] motion-state-change motion-reduce:transition-none',
        'hover:text-text-primary',
      )}
      {...useAssetButton(props)}
    >
      <span
        className={cn(
          'relative flex h-thumb items-center justify-center rounded-sm bg-fill-selected',
          'text-text-muted',
        )}
      >
        <Icon name={KIND_ICON[asset.kind]} size="lg" />
        {(props.inUse ?? 0) > 0 ? <InUseDot className="absolute start-1-5 top-1-5" /> : null}
        {asset.length === undefined ? null : (
          <span className="absolute end-1 bottom-1 rounded-xs bg-scrim px-1 text-caption text-text-secondary tabular-nums">
            {formatShort(asset.length)}
          </span>
        )}
      </span>
      <span className="truncate">{asset.name}</span>
    </Button>
  );
}

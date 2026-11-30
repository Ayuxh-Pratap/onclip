'use client';

import { useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { Popover, PopoverContent } from '@/components/ui/popover';
import type { TrackId } from '@/data';
import { tokens } from '@/design-system/tokens';
import { isClipSelected } from '@/features/timeline/store';
import { CLIP_KIND_ICON, formatShort } from '@/features/timeline/timeline';
import { useTimeline, useTimelineActions } from '@/features/timeline/TimelineProvider';
import { cn } from '@/lib/cn';
import { AssetCard, AssetRow, type AssetPlace } from './AssetRow';
import { Hint, LevelField, Prop, Section, SwitchField } from './fields';
import { ImportProgress } from './MediaView';
import { mediaFor, shapesIn, trackRows } from './panel';
import { CARD_GRID, LIST_ROWS, ROW, ROW_META, ROW_NAME } from './styles';
import { useImport } from './useImport';

/** What each track's view is called, and what its Add section offers. */
export const TRACK_VIEW: Record<Exclude<TrackId, 'caption'>, { add: string; empty: string }> = {
  text: {
    add: 'Add over the video',
    empty: 'Nothing over the video yet. Add text, media or a shape above.',
  },
  video: { add: 'Add to the video', empty: 'No shots yet. Add video or a blank above.' },
  voice: { add: 'Add a voiceover', empty: 'No voiceover yet. Add a recording above.' },
  music: { add: 'Add music', empty: 'No music yet. Add a piece above.' },
};

const HAS_SOUND: Record<TrackId, boolean> = {
  text: false,
  video: true,
  voice: true,
  music: true,
  caption: false,
};

/** A blank clip opens at this many seconds. */
const BLANK_SECONDS = 5;

/** One of the big choices at the top of Overlays and Video: an icon over a word. */
const TILE = cn(
  'flex h-auto min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-md px-1 py-2-5',
  'bg-surface-card text-caption text-text-secondary',
  'transition-[background-color,color] motion-state-change motion-reduce:transition-none',
  'hover:bg-surface-raised hover:text-text-primary data-popup-open:bg-surface-raised',
);

/**
 * A track's view: what can be added to it, the clips on it, and its switches. The same switches
 * as the right-click menu on the track's icon, in the same store, so the two always agree.
 */
export function TrackView({ track }: { track: Exclude<TrackId, 'caption'> }) {
  const { add } = TRACK_VIEW[track];
  const importing = useTimeline((state) => state.importing.length > 0);
  return (
    <>
      <Section title={add}>
        {track === 'text' ? <OverlayTiles /> : null}
        {track === 'video' ? <VideoTiles /> : null}
        {track === 'voice' || track === 'music' ? <AddList track={track} /> : null}
      </Section>
      {importing ? <ImportProgress /> : null}
      <OnTrack track={track} />
      <TrackSwitches track={track} />
    </>
  );
}

/** Overlays: a text, a photo or footage from the media (or the computer), or a shape. */
function OverlayTiles() {
  const actions = useTimelineActions();
  const shapes = useTimeline(useShallow((state) => shapesIn(state.assets)));
  return (
    <div className="flex gap-1-5">
      <Button
        className={TILE}
        aria-label="Add text"
        onClick={(event) => actions.addTitle('plain', event.nativeEvent)}
      >
        <Icon name="text" size="lg" />
        Text
      </Button>
      <MediaChooser
        track="text"
        where="overlay"
        label="Add media over the video"
        icon="image"
        word="Media"
      />
      <Menu
        onAction={(value, details) => {
          const shape = shapes.find((asset) => asset.id === value);
          if (shape !== undefined) actions.addMedia(shape, 'overlay', details.event);
        }}
      >
        <MenuTrigger aria-label="Add a shape" className={TILE}>
          <Icon name="element" size="lg" />
          Shape
        </MenuTrigger>
        <MenuContent aria-label="Shapes" className="w-menu">
          {shapes.map((shape) => (
            <MenuItem key={shape.id} value={shape.id}>
              {shape.name}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  );
}

/** Video: footage from the media (or the computer), or a blank of a chosen length. */
function VideoTiles() {
  const blankTile = useRef<HTMLButtonElement>(null);
  const [blankOpen, setBlankOpen] = useState(false);
  return (
    <div className="flex gap-1-5">
      <MediaChooser track="video" where="track" label="Add video" icon="film" word="Video" />
      <Button
        ref={blankTile}
        className={TILE}
        aria-label="Add a blank"
        aria-haspopup="dialog"
        onClick={() => setBlankOpen(true)}
      >
        <Icon name="blank" size="lg" />
        Blank
      </Button>
      <BlankPopover anchor={blankTile} open={blankOpen} onOpenChange={setBlankOpen} />
    </div>
  );
}

/**
 * A tile that opens a chooser of the files from the media that fit `track`, and Upload from your
 * computer, which imports files and adds them where the chooser adds.
 */
function MediaChooser({
  track,
  where,
  label,
  icon,
  word,
}: {
  track: TrackId;
  where: AssetPlace;
  label: string;
  icon: IconName;
  word: string;
}) {
  const actions = useTimelineActions();
  const assets = useTimeline(
    useShallow((state) =>
      mediaFor(state.assets, track).filter((asset) => !state.removedAssets.includes(asset.id)),
    ),
  );
  const importing = useTimeline((state) => state.importing.length > 0);
  const startImport = useImport();
  // The tile, held in state so the chooser can be anchored to it while rendering.
  const [tile, setTile] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const placed = where === 'overlay' ? 'over the video' : 'to the video';

  return (
    <>
      <Button
        ref={setTile}
        className={TILE}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name={icon} size="lg" />
        {word}
      </Button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent
          anchor={tile}
          side="bottom"
          align="start"
          sideOffset={tokens.space['2']}
          aria-label={label}
          className="flex w-chooser flex-col gap-2 p-2"
        >
          <span className="px-0-5 text-label text-text-secondary">From your media</span>
          {assets.length === 0 ? (
            <Hint>Nothing in the media yet.</Hint>
          ) : (
            <ul className={CARD_GRID}>
              {assets.map((asset) => (
                <li key={asset.id} className="min-w-0">
                  <AssetCard
                    asset={asset}
                    where={where}
                    label={`Add ${asset.name} ${placed}`}
                    onAdded={() => setOpen(false)}
                  />
                </li>
              ))}
            </ul>
          )}
          <Button
            className={cn(ROW, 'border-t-(length:--spacing-border) border-hairline')}
            disabled={importing}
            focusableWhenDisabled
            onClick={() => {
              setOpen(false);
              startImport((added) => {
                for (const asset of added) actions.addMedia(asset, where);
              });
            }}
          >
            <Icon name="upload" size="sm" />
            <span className={ROW_NAME}>Upload from your computer…</span>
          </Button>
        </PopoverContent>
      </Popover>
    </>
  );
}

/** Voiceover and Music: their files from the media, and recording, which comes later. */
function AddList({ track }: { track: 'voice' | 'music' }) {
  const assets = useTimeline(useShallow((state) => mediaFor(state.assets, track)));
  return (
    <ul className={LIST_ROWS}>
      {assets.map((asset) => (
        <li key={asset.id}>
          <AssetRow asset={asset} />
        </li>
      ))}
      {track === 'voice' ? (
        <li>
          <Button unavailable className={cn(ROW, 'opacity-(--opacity-disabled)')}>
            <Icon name="mic" size="sm" />
            <span className={ROW_NAME}>Record a voiceover</span>
            <span className={ROW_META}>Soon</span>
          </Button>
        </li>
      ) : null}
    </ul>
  );
}

/**
 * The clips on the track, by time, each with an icon for what it is. A press chooses one and
 * moves the playhead to it.
 */
function OnTrack({ track }: { track: Exclude<TrackId, 'caption'> }) {
  const actions = useTimelineActions();
  const timeline = useTimeline((state) => state.timeline);
  const assets = useTimeline((state) => state.assets);
  const rows = useMemo(() => trackRows(timeline, track, assets), [timeline, track, assets]);
  const selection = useTimeline((state) => state.selection);
  const select = useTimeline((state) => state.selectClip);

  return (
    <Section title="On this track" count={rows.length}>
      {rows.length === 0 ? (
        <Hint>{TRACK_VIEW[track].empty}</Hint>
      ) : (
        <ul className={LIST_ROWS}>
          {rows.map((row) => (
            <li key={row.id}>
              <Button
                className={ROW}
                data-kind={row.kind}
                aria-current={isClipSelected(selection, row.id) ? 'true' : undefined}
                onClick={() => {
                  select(row.id);
                  actions.seek(row.start);
                }}
              >
                <Icon name={CLIP_KIND_ICON[row.kind]} size="sm" className="flex-none" />
                <span className={ROW_NAME}>{row.name}</span>
                <span className={ROW_META}>{formatShort(row.start)}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Mute (or Hide), Lock, and for a track with sound its level. */
export function TrackSwitches({ track }: { track: TrackId }) {
  const actions = useTimelineActions();
  const settings = useTimeline((state) => state.timeline.tracks[track]);
  const sound = HAS_SOUND[track];
  return (
    <Section title="Track">
      <SwitchField
        label={sound ? 'Mute' : 'Hide'}
        checked={sound ? settings.muted : settings.hidden}
        onChange={(on, event) => actions.setTrack(track, sound ? 'muted' : 'hidden', on, event)}
      />
      <SwitchField
        label="Lock"
        checked={settings.locked}
        onChange={(on, event) => actions.setTrack(track, 'locked', on, event)}
      />
      {sound ? (
        <Prop label="Volume">
          <LevelField
            label="Track volume"
            value={settings.volume}
            onCommit={(volume, event) => actions.setTrackVolume(track, volume, event)}
          />
        </Prop>
      ) : null}
    </Section>
  );
}

/** How long a blank clip should be, then Add: it lands at the playhead. */
function BlankPopover({
  anchor,
  open,
  onOpenChange,
}: {
  anchor: React.RefObject<HTMLButtonElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const actions = useTimelineActions();
  const [text, setText] = useState(String(BLANK_SECONDS));
  const seconds = Number(text);
  const valid = Number.isFinite(seconds) && seconds > 0;
  const add = (event?: Event): void => {
    if (!valid) return;
    actions.addBlank(seconds, event);
    onOpenChange(false);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverContent
        anchor={anchor.current}
        side="right"
        align="start"
        sideOffset={tokens.space['2']}
        aria-label="Blank clip"
        className="flex w-menu flex-col gap-2 p-2"
      >
        <span className="text-label text-text-secondary">Blank clip</span>
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add(event.nativeEvent);
          }}
        >
          <span className="flex h-control-md min-w-0 flex-1 items-center gap-1 rounded-sm bg-fill-hover px-2">
            <Input
              aria-label="Length in seconds"
              inputMode="decimal"
              value={text}
              onValueChange={(value) => setText(value)}
              className="min-w-0 flex-1 text-body tabular-nums"
            />
            <span className="text-supporting text-text-tertiary">s</span>
          </span>
          <Button
            type="submit"
            variant="inverse"
            disabled={!valid}
            className="h-control-md rounded-sm px-3"
          >
            Add
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

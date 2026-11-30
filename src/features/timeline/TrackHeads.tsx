'use client';

import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
} from '@/components/ui/menu';
import { Tooltip } from '@/components/ui/tooltip';
import type { TrackId } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { cn } from '@/lib/cn';
import { useTimeline, useTimelineActions } from './TimelineProvider';

/** Each kind's icon in its colour, and the name of what its + offers. Video stays grey. */
const TRACK: Record<TrackId, { icon: IconName; color: string; add: string }> = {
  text: { icon: 'layers', color: 'text-kind-text', add: 'Add over the video' },
  video: { icon: 'film', color: 'text-text-tertiary', add: 'Add to the video' },
  voice: { icon: 'mic', color: 'text-kind-voice', add: 'Add a voiceover' },
  music: { icon: 'music', color: 'text-kind-music', add: 'Add music' },
  caption: { icon: 'captions', color: 'text-kind-caption', add: 'Add captions' },
};

const HAS_SOUND: Record<TrackId, boolean> = {
  text: false,
  video: true,
  voice: true,
  music: true,
  caption: false,
};

/**
 * The tracks down the left of the timeline, as their kinds' icons with no lines around them, as
 * the VN editor shows them. A press on an icon opens its track's view in the left panel, where
 * things are added to it; a right-click (or Shift+F10) offers Mute (or Hide) and Lock.
 */
export function TrackHeads() {
  const tracks = useTimeline((state) => state.trackList);
  return (
    <div className="flex min-h-0 flex-col overflow-hidden" data-track-heads="">
      {/* Level with the ruler. */}
      <div className="h-ruler flex-none" />
      {tracks.map((track) => (
        <Head key={track.id} track={track.id} name={track.name} />
      ))}
    </div>
  );
}

function Head({ track, name }: { track: TrackId; name: string }) {
  const actions = useTimelineActions();
  const settings = useTimeline((state) => state.timeline.tracks[track]);
  const showView = useEditor((state) => state.setLeftView);
  const { icon, color, add } = TRACK[track];
  const sound = HAS_SOUND[track];
  const off = sound ? settings.muted : settings.hidden;
  const offSwitch = sound ? 'muted' : 'hidden';

  return (
    <Menu>
      <MenuContextTrigger
        role="group"
        aria-label={name}
        className="flex h-lane flex-none items-center justify-center"
        data-track={track}
      >
        <Tooltip label={add} side="right">
          <Button
            aria-label={add}
            variant="ghost"
            size="md"
            className={cn('relative', color, off && 'opacity-(--opacity-disabled)')}
            onClick={() => showView(track)}
          >
            <Icon name={icon} size="md" />
            <Icon
              name="add"
              size="xs"
              className="absolute end-0-5 bottom-0-5 rounded-full bg-panel text-text-primary"
            />
            {settings.locked ? (
              <Icon
                name="lock"
                size="xs"
                className="absolute start-0-5 top-0-5 text-text-secondary"
              />
            ) : null}
          </Button>
        </Tooltip>
      </MenuContextTrigger>
      <MenuContent aria-label={`${name} track`}>
        <MenuGroup>
          <MenuGroupLabel>{name}</MenuGroupLabel>
          <MenuCheckboxItem
            value={sound ? 'mute' : 'hide'}
            checked={off}
            onCheckedChange={(checked, details) =>
              actions.setTrack(track, offSwitch, checked, details.event)
            }
          >
            {sound ? 'Mute' : 'Hide'}
          </MenuCheckboxItem>
          <MenuCheckboxItem
            value="lock"
            checked={settings.locked}
            onCheckedChange={(checked, details) =>
              actions.setTrack(track, 'locked', checked, details.event)
            }
          >
            Lock
          </MenuCheckboxItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

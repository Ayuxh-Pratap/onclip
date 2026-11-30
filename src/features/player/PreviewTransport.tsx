'use client';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Tooltip } from '@/components/ui/tooltip';
import { PLAY_BUTTON } from '@/features/timeline/DockBar';
import { formatTimecode, timelineLength } from '@/features/timeline/timeline';
import { useTimeline, useTimelineActions } from '@/features/timeline/TimelineProvider';

/** In Preview the timeline steps aside; under the video stay only play and the timecode. */
export function PreviewTransport() {
  const actions = useTimelineActions();
  const playing = useTimeline((state) => state.playing);
  const time = useTimeline((state) => state.time);
  const length = useTimeline((state) => timelineLength(state.timeline));

  return (
    <div
      role="group"
      aria-label="Playback"
      className="flex flex-none items-center justify-center gap-2-5 pb-stage-inset text-supporting text-text-tertiary tabular-nums"
    >
      <Tooltip label={playing ? 'Pause' : 'Play'} shortcut="space">
        <Button
          aria-label={playing ? 'Pause' : 'Play'}
          variant="inverse"
          className={PLAY_BUTTON}
          onClick={actions.togglePlaying}
        >
          <Icon name={playing ? 'pause' : 'play'} size="sm" className="fill-current" />
        </Button>
      </Tooltip>
      <span>
        {formatTimecode(time)} / {formatTimecode(length)}
      </span>
    </div>
  );
}

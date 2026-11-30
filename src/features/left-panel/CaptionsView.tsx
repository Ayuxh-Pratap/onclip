'use client';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Tooltip } from '@/components/ui/tooltip';
import type { CaptionStyle } from '@/data';
import { formatShort } from '@/features/timeline/timeline';
import { useTimeline, useTimelineActions } from '@/features/timeline/TimelineProvider';
import { cn } from '@/lib/cn';
import { ChoiceField, Hint, Prop, Section, TextField } from './fields';
import { cueAt } from './panel';
import { LIST_ROWS } from './styles';
import { TrackSwitches } from './TrackView';

const STYLES: readonly { value: CaptionStyle; label: string }[] = [
  { value: 'box', label: 'Box' },
  { value: 'outline', label: 'Outline' },
  { value: 'bold', label: 'Bold' },
];

/**
 * Captions: Generate from the voiceover (the transcription comes in a later slice, so the button
 * is shown and does nothing yet), the lines as editable rows with their times, and the look.
 */
export function CaptionsView() {
  const actions = useTimelineActions();
  const cues = useTimeline((state) => state.timeline.cues);
  const style = useTimeline((state) => state.timeline.captionStyle);
  const nowId = useTimeline((state) => cueAt(state.timeline.cues, state.time)?.id);

  return (
    <>
      <Section
        title="Captions"
        count={cues.length === 0 ? undefined : cues.length}
        action={
          <Tooltip label="Transcribing the voiceover comes next" side="bottom">
            <Button
              unavailable
              variant={cues.length === 0 ? 'inverse' : 'ghost'}
              className="h-control-sm gap-1 rounded-sm px-2 text-row"
            >
              <Icon name="sparkle" size="xs" />
              {cues.length === 0 ? 'Generate' : 'Redo'}
            </Button>
          </Tooltip>
        }
      >
        {cues.length === 0 ? (
          <Hint>
            Generate captions from the voiceover. Each line becomes a clip you can edit and retime.
          </Hint>
        ) : (
          <ul className={LIST_ROWS} aria-label="Caption lines">
            {cues.map((cue) => (
              <li
                key={cue.id}
                className={cn(
                  'flex items-center gap-1-5 rounded-sm',
                  cue.id === nowId && 'bg-fill-selected',
                )}
                aria-current={cue.id === nowId ? 'time' : undefined}
              >
                <Button
                  className="h-control-sm flex-none px-1 text-caption text-text-muted tabular-nums"
                  aria-label={`Go to ${formatShort(cue.start)}`}
                  onClick={() => actions.seek(cue.start)}
                >
                  {formatShort(cue.start)}
                </Button>
                <TextField
                  label={`Caption at ${formatShort(cue.start)}`}
                  value={cue.text}
                  className="bg-transparent"
                  onCommit={(text, event) => actions.editCue(cue.id, text, event)}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Style">
        <Prop label="Look">
          <ChoiceField
            label="Caption style"
            value={style}
            options={STYLES}
            onChoose={(next, event) => actions.setCaptionStyle(next, event)}
          />
        </Prop>
      </Section>
      <TrackSwitches track="caption" />
    </>
  );
}

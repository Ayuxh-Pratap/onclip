'use client';

import { Button } from '@/components/ui/button';
import type { BlankClip, Clip, MediaClip, OverlayClip, TextClip } from '@/data';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import { selectedClipIds, type Selection } from '@/features/timeline/store';
import {
  clipEnd,
  clipName,
  formatTimecode,
  isBlankClip,
  isMediaClip,
  isOverlayClip,
  isTextClip,
  CLIP_KIND_ICON,
  CLIP_KIND_NAMES,
  clipKind,
  TEXT_STYLE_NAMES,
} from '@/features/timeline/timeline';
import { Icon } from '@/components/ui/icon';
import { useTimeline, useTimelineActions } from '@/features/timeline/TimelineProvider';
import {
  ChoiceField,
  CloseButton,
  LevelField,
  LongTextField,
  NumberField,
  Prop,
  Section,
  SelectField,
  TextField,
} from './fields';
import { VIEW_NAMES } from './views';

const FONTS = ['Inter', 'Space Grotesk', 'Georgia', 'Courier New'].map((font) => ({
  value: font,
  label: font,
}));
const WEIGHTS = [
  { value: '400', label: 'Regular' },
  { value: '500', label: 'Medium' },
  { value: '600', label: 'Semibold' },
  { value: '700', label: 'Bold' },
];
/** What a text is: each style brings its own size, weight, place and entrance. */
const TEXT_STYLES = (['title', 'lower', 'plain', 'quote'] as const).map((value) => ({
  value,
  label: TEXT_STYLE_NAMES[value],
}));
const ANIMATIONS = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'rise', label: 'Rise' },
] as const;
const SPEEDS = [
  { value: '0.5', label: '0.5×' },
  { value: '1', label: '1×' },
  { value: '1.5', label: '1.5×' },
  { value: '2', label: '2×' },
] as const;

/** Edits of one field of the inspected clip, each one undoable step. */
type SetField = (field: string, value: unknown, event?: Event) => void;

/**
 * The selected clip's fields, compact, no cards. Several clips: how many, and what applies to
 * all of them. A caption line: its text and times. Its × goes back to the view before.
 */
export function Inspect({ selection }: { selection: NonNullable<Selection> }) {
  const view = useEditor((state) => state.leftView);
  const setInspecting = useEditor((state) => state.setInspecting);
  const clearSelection = useTimeline((state) => state.select);
  const close = (
    <CloseButton
      label={`Back to ${VIEW_NAMES[view]}`}
      onClose={() => {
        setInspecting(false);
        clearSelection(null);
      }}
    />
  );

  if (selection.kind === 'cue') return <CueInspect id={selection.id} close={close} />;
  if (selection.kind === 'marker') return <MarkerInspect id={selection.id} close={close} />;
  const ids = selectedClipIds(selection);
  if (ids.length > 1) return <ManyInspect count={ids.length} close={close} />;
  return <ClipInspect id={ids[0] ?? ''} close={close} />;
}

function ClipInspect({ id, close }: { id: string; close: React.ReactNode }) {
  const actions = useTimelineActions();
  const clip = useTimeline((state) => state.timeline.clips.find((item) => item.id === id));
  const name = useTimeline((state) => (clip === undefined ? '' : clipName(clip, state.assets)));
  const length = useTimeline((state) =>
    clip !== undefined && 'assetId' in clip
      ? state.assets.find((asset) => asset.id === clip.assetId)?.length
      : undefined,
  );
  const locked = useTimeline((state) =>
    clip === undefined ? false : state.timeline.tracks[clip.track].locked,
  );
  if (clip === undefined) return null;
  // Each change plays the clip again from its start, so its effect shows at once.
  const set: SetField = (field, value, event) => {
    if (actions.setField(id, field, value, event)) actions.replay(id);
  };
  const kind = clipKind(clip);

  return (
    <>
      <Section title={isTextClip(clip) ? 'Text' : name} action={close}>
        {locked ? <p className="m-0 text-row text-text-muted">The track is locked.</p> : null}
        {isTextClip(clip) ? (
          <LongTextField
            disabled={locked}
            label="Text"
            value={clip.text}
            onCommit={(text, e) => set('text', text, e)}
          />
        ) : (
          <>
            <Prop label="Kind">
              <span
                aria-label="Kind"
                className="flex items-center gap-1-5 text-row text-text-secondary"
              >
                <Icon name={CLIP_KIND_ICON[kind]} size="sm" />
                {CLIP_KIND_NAMES[kind]}
              </span>
            </Prop>
            {length === undefined ? null : (
              <Prop label="Source">
                <span className="text-row text-text-secondary tabular-nums">
                  {formatTimecode(length)}
                </span>
              </Prop>
            )}
          </>
        )}
      </Section>
      <fieldset disabled={locked} className="m-0 flex min-w-0 flex-col border-0 p-0">
        {isTextClip(clip) ? <TextFields clip={clip} set={set} /> : null}
        {isMediaClip(clip) ? <MediaFields clip={clip} set={set} /> : null}
        {isOverlayClip(clip) ? <OverlayFields clip={clip} set={set} /> : null}
        {isBlankClip(clip) ? <BlankFields clip={clip} set={set} /> : null}
      </fieldset>
      <fieldset disabled={locked} className="m-0 flex min-w-0 flex-col border-0 p-0">
        <Timing clip={clip} />
      </fieldset>
    </>
  );
}

function TextFields({ clip, set }: { clip: TextClip; set: SetField }) {
  const actions = useTimelineActions();
  return (
    <>
      {/* The style takes the panel's width: its four names do not fit beside a label. */}
      <Section title="Style">
        <ChoiceField
          label="Text style"
          fit
          value={clip.style}
          options={TEXT_STYLES}
          onChoose={(v, e) => {
            if (actions.setTextStyle(clip.id, v, e)) actions.replay(clip.id);
          }}
        />
      </Section>
      <Section title="Type">
        <Prop label="Font">
          <SelectField
            label="Font"
            value={clip.font}
            options={FONTS}
            onChoose={(v, e) => set('font', v, e)}
          />
        </Prop>
        <Prop label="Weight">
          <SelectField
            label="Weight"
            value={String(clip.weight)}
            options={WEIGHTS}
            onChoose={(v, e) => set('weight', Number(v), e)}
          />
          <NumberField
            label="Size"
            unit="Size"
            value={clip.size}
            min={8}
            max={200}
            onCommit={(v, e) => set('size', v, e)}
          />
        </Prop>
        <Prop label="Colour">
          <TextField
            label="Colour"
            value={clip.color}
            prefix={<Swatch color={clip.color} />}
            onCommit={(v, e) => set('color', v.trim(), e)}
          />
        </Prop>
      </Section>
      <Section title="Layout">
        <Position x={clip.x} y={clip.y} set={set} />
        <Prop label="In">
          <ChoiceField
            label="Entrance"
            value={clip.animation}
            options={ANIMATIONS}
            onChoose={(v, e) => set('animation', v, e)}
          />
        </Prop>
      </Section>
    </>
  );
}

function MediaFields({ clip, set }: { clip: MediaClip; set: SetField }) {
  const video = clip.track === 'video';
  return (
    <Section title={video ? 'Playback' : 'Sound'}>
      {video ? (
        <Prop label="Speed">
          <ChoiceField
            label="Speed"
            value={String(clip.speed) as (typeof SPEEDS)[number]['value']}
            options={SPEEDS}
            onChoose={(v, e) => set('speed', Number(v), e)}
          />
        </Prop>
      ) : null}
      <Prop label="Volume">
        <LevelField label="Volume" value={clip.volume} onCommit={(v, e) => set('volume', v, e)} />
      </Prop>
      {video ? (
        <Prop label="Opacity">
          <LevelField
            label="Opacity"
            value={clip.opacity}
            onCommit={(v, e) => set('opacity', v, e)}
          />
        </Prop>
      ) : (
        <Prop label="Fades">
          <NumberField
            label="Fade in"
            unit="In"
            value={clip.fadeIn}
            min={0}
            max={10}
            step={0.5}
            onCommit={(v, e) => set('fadeIn', v, e)}
          />
          <NumberField
            label="Fade out"
            unit="Out"
            value={clip.fadeOut}
            min={0}
            max={10}
            step={0.5}
            onCommit={(v, e) => set('fadeOut', v, e)}
          />
        </Prop>
      )}
    </Section>
  );
}

function OverlayFields({ clip, set }: { clip: OverlayClip; set: SetField }) {
  return (
    <Section title="Layout">
      {clip.overlay === 'element' ? (
        <Prop label="Colour">
          <TextField
            label="Colour"
            value={clip.color ?? ''}
            prefix={<Swatch color={clip.color ?? ''} />}
            onCommit={(v, e) => set('color', v.trim(), e)}
          />
        </Prop>
      ) : null}
      <Position x={clip.x} y={clip.y} set={set} />
      <Prop label="Size">
        <NumberField
          label="Size"
          unit="%"
          value={Math.round(clip.scale * 100)}
          min={5}
          max={100}
          onCommit={(v, e) => set('scale', v / 100, e)}
        />
      </Prop>
      <Prop label="Opacity">
        <LevelField
          label="Opacity"
          value={clip.opacity}
          onCommit={(v, e) => set('opacity', v, e)}
        />
      </Prop>
    </Section>
  );
}

function BlankFields({ clip, set }: { clip: BlankClip; set: SetField }) {
  return (
    <Section title="Fill">
      <Prop label="Colour">
        <TextField
          label="Colour"
          value={clip.color}
          prefix={<Swatch color={clip.color} />}
          onCommit={(v, e) => set('color', v.trim(), e)}
        />
      </Prop>
    </Section>
  );
}

/** Where in the frame, in percent of its width and height. */
function Position({ x, y, set }: { x: number; y: number; set: SetField }) {
  return (
    <Prop label="Position">
      <NumberField
        label="Position X"
        unit="X"
        value={Math.round(x * 100)}
        min={0}
        max={100}
        onCommit={(v, e) => set('x', v / 100, e)}
      />
      <NumberField
        label="Position Y"
        unit="Y"
        value={Math.round(y * 100)}
        min={0}
        max={100}
        onCommit={(v, e) => set('y', v / 100, e)}
      />
    </Prop>
  );
}

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="size-swatch flex-none rounded-xs ring-(length:--spacing-hairline) ring-hairline"
      style={{ backgroundColor: color }}
    />
  );
}

/** The longest a start or a length can be typed, in seconds: ten minutes. */
const LONGEST = 600;

/** Where a clip starts and how long it runs, each typed in seconds as one undoable edit. */
function Timing({ clip }: { clip: Clip }) {
  const actions = useTimelineActions();
  const seconds = (value: number) => Math.round(value * 100) / 100;
  return (
    <Section title="Timing">
      <Prop label="Time">
        <NumberField
          label="Start"
          unit="Start"
          value={seconds(clip.start)}
          min={0}
          max={LONGEST}
          step={0.1}
          onCommit={(start, event) => {
            if (actions.setStart(clip.id, start, event)) actions.replay(clip.id);
          }}
        />
        <NumberField
          label="Length"
          unit="Len"
          value={seconds(clip.duration)}
          min={0.1}
          max={LONGEST}
          step={0.1}
          onCommit={(duration, event) => {
            if (actions.setLength(clip.id, duration, event)) actions.replay(clip.id);
          }}
        />
      </Prop>
      <Prop label="Runs">
        <span className="text-row text-text-secondary tabular-nums" aria-label="Time">
          {formatTimecode(clip.start)} – {formatTimecode(clipEnd(clip))}
        </span>
      </Prop>
    </Section>
  );
}

/** A marker's name and time, each one undoable edit. */
function MarkerInspect({ id, close }: { id: string; close: React.ReactNode }) {
  const actions = useTimelineActions();
  const marker = useTimeline((state) => state.timeline.markers.find((item) => item.id === id));
  if (marker === undefined) return null;
  return (
    <Section title="Marker" action={close}>
      <Prop label="Name">
        <TextField
          label="Marker name"
          value={marker.label}
          onCommit={(label, event) => actions.renameMarker(id, label, event)}
        />
      </Prop>
      <Prop label="Time">
        <NumberField
          label="Marker time"
          unit="At"
          value={Math.round(marker.time * 100) / 100}
          min={0}
          max={LONGEST}
          step={0.1}
          onCommit={(time, event) => actions.moveMarker(id, time, event)}
        />
      </Prop>
      <p className="m-0 text-row text-text-muted">
        Alt and an arrow nudge it; Delete takes it away.
      </p>
    </Section>
  );
}

function ManyInspect({ count, close }: { count: number; close: React.ReactNode }) {
  const actions = useTimelineActions();
  return (
    <Section title={`${count} clips`} action={close}>
      <p className="m-0 text-row text-text-tertiary">
        Drag one to move them together. Alt and an arrow nudges them.
      </p>
      <div className="flex flex-wrap gap-1-5">
        <Button
          className="h-control-sm rounded-sm px-2 text-row"
          onClick={(e) => actions.duplicate(e.nativeEvent)}
        >
          Duplicate
        </Button>
        <Button
          className="h-control-sm rounded-sm px-2 text-row"
          onClick={(e) => actions.remove(e.nativeEvent)}
        >
          Delete
        </Button>
        <Button
          className="h-control-sm rounded-sm px-2 text-row"
          onClick={(e) => actions.rippleDelete(e.nativeEvent)}
        >
          Delete and close gaps
        </Button>
      </div>
    </Section>
  );
}

function CueInspect({ id, close }: { id: string; close: React.ReactNode }) {
  const actions = useTimelineActions();
  const cue = useTimeline((state) => state.timeline.cues.find((item) => item.id === id));
  if (cue === undefined) return null;
  return (
    <Section title="Caption line" action={close}>
      <LongTextField
        label="Caption text"
        value={cue.text}
        onCommit={(text, event) => actions.editCue(cue.id, text, event)}
      />
      <Prop label="Time">
        <span className="text-row text-text-secondary tabular-nums">
          {formatTimecode(cue.start)} – {formatTimecode(cue.end)}
        </span>
      </Prop>
    </Section>
  );
}

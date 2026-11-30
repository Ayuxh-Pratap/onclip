import { createChange, definePrimitive, type ChangeDetails } from '@/components/ui/primitive';
import type { Timeline, TrackId } from '@/data';
import { emptyTimeline } from './timeline';

/** A track switch an edit can turn on or off. */
export type TrackSwitch = 'muted' | 'hidden' | 'locked';

/**
 * What the timeline asks the feature to work out. Each edit returns the next timeline, or null
 * when it does nothing; a step an agent cannot take throws, and its message goes back to it.
 * `clip` is a clip's id or its name; left out, it means the chosen clips.
 */
export interface TimelineCommands {
  split(clip?: string, time?: number): Timeline | null;
  duplicate(clip?: string): Timeline | null;
  remove(clip?: string): Timeline | null;
  rippleDelete(clip?: string): Timeline | null;
  move(clip: string, start: number): Timeline | null;
  trim(clip: string, start: number, end: number): Timeline | null;
  /** Moves the chosen clips by `seconds`, together. */
  nudge(seconds: number): Timeline | null;
  /** Sets one field of a clip, such as a title's size or a clip's volume. */
  set(clip: string, field: string, value: unknown): Timeline | null;
  moveToTrack(clip: string, track: TrackId, start?: number): Timeline | null;
  cut(): Timeline | null;
  paste(): Timeline | null;
  addMarker(time?: number): Timeline | null;
  removeMarker(marker: string): Timeline | null;
  setTrack(track: TrackId, setting: TrackSwitch, on: boolean): Timeline | null;
  copy(): void;
  select(clip: string): void;
  selectMany(clips: string[]): void;
  seek(time: number): void;
  play(): void;
  pause(): void;
  setRate(rate: number): void;
  setZoom(zoom: number): void;
  fit(): void;
}

export interface TimelineOptions {
  value?: Timeline;
  onValueChange?: (value: Timeline, details: ChangeDetails<string>) => void;
  commands?: TimelineCommands;
}

/**
 * The timeline as a UI SDK primitive. Its value is the whole edit (clips, captions, markers,
 * track switches, format), so every edit is one change with its source, which the history
 * records and can undo by source. A person's drags and an agent's steps reach the same change.
 * The value is controlled: the feature's store owns it.
 */
export const timelinePrimitive = definePrimitive({
  name: 'timeline',
  options: { value: 'value', onValueChange: 'callback', commands: 'value' },
  controlled: ['value'],
  state: (options: TimelineOptions) => ({ value: options.value ?? emptyTimeline() }),
  sync: (options) => (options.value === undefined ? {} : { value: options.value }),
  api: (context) => {
    const change = createChange(context);
    const commands = (): TimelineCommands => {
      const found = context.options().commands;
      if (found === undefined) throw new Error('The timeline is not ready yet.');
      return found;
    };
    /** Applies an edit the feature worked out. False when it changed nothing. */
    const apply = (next: Timeline | null, reason: string, event?: Event): boolean =>
      next !== null && change('value', next, { reason, event });

    return {
      apply,
      /** Puts back a whole timeline: what undo and redo use. */
      setValue: (value: Timeline, event?: Event) =>
        change('value', value, { reason: 'imperative', event }),
      split: (clip?: string, time?: number) => apply(commands().split(clip, time), 'split'),
      duplicate: (clip?: string) => apply(commands().duplicate(clip), 'duplicate'),
      remove: (clip?: string) => apply(commands().remove(clip), 'remove'),
      rippleDelete: (clip?: string) => apply(commands().rippleDelete(clip), 'remove'),
      move: (clip: string, start: number) => apply(commands().move(clip, start), 'move'),
      trim: (clip: string, start: number, end: number) =>
        apply(commands().trim(clip, start, end), 'trim'),
      nudge: (seconds: number) => apply(commands().nudge(seconds), 'nudge'),
      set: (clip: string, field: string, value: unknown) =>
        apply(commands().set(clip, field, value), 'input'),
      moveToTrack: (clip: string, track: TrackId, start?: number) =>
        apply(commands().moveToTrack(clip, track, start), 'move'),
      cut: () => apply(commands().cut(), 'remove'),
      paste: () => apply(commands().paste(), 'insert'),
      addMarker: (time?: number) => apply(commands().addMarker(time), 'insert'),
      removeMarker: (marker: string) => apply(commands().removeMarker(marker), 'remove'),
      setTrack: (track: TrackId, setting: TrackSwitch, on: boolean) =>
        apply(commands().setTrack(track, setting, on), 'press'),
      copy: () => commands().copy(),
      select: (clip: string) => commands().select(clip),
      selectMany: (clips: string[]) => commands().selectMany(clips),
      seek: (time: number) => commands().seek(time),
      play: () => commands().play(),
      pause: () => commands().pause(),
      setRate: (rate: number) => commands().setRate(rate),
      setZoom: (zoom: number) => commands().setZoom(zoom),
      fit: () => commands().fit(),
    };
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: 'group' }) }),
  }),
  agent: {
    actions: [
      'setValue',
      'select',
      'selectMany',
      'seek',
      'play',
      'pause',
      'setRate',
      'split',
      'duplicate',
      'remove',
      'rippleDelete',
      'move',
      'trim',
      'nudge',
      'set',
      'moveToTrack',
      'copy',
      'cut',
      'paste',
      'addMarker',
      'removeMarker',
      'setTrack',
      'setZoom',
      'fit',
    ],
  },
});

export type TimelineApi = ReturnType<typeof timelinePrimitive>['types']['api'];

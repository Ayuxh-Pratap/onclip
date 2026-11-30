import { act, createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createAgent } from '@/components/ui/agent';
import { EditorShortcuts } from '@/features/editor/EditorShortcuts';
import { renderEditor } from '@/test/render-editor';
import { Dock } from './Dock';
import { selectedClipIds } from './store';

// jsdom lays nothing out: every box is at 0,0 with no size. The lanes therefore start at the
// top-left corner, a pixel across is 1/zoom seconds, and a lane is `--spacing-lane` (32px) down.
const LANE = 32;
const ZOOM = 30;
const row = { text: 0, video: 1, voice: 2, music: 3, caption: 4 } as const;
const y = (track: keyof typeof row) => row[track] * LANE + LANE / 2;
const x = (seconds: number) => seconds * ZOOM;

const open = () =>
  renderEditor(
    <>
      <Dock />
      <EditorShortcuts />
    </>,
  );

const clip = (id: string) => document.querySelector(`[data-clip="${id}"]`) as HTMLElement;
const lane = (track: string) => document.querySelector(`[data-lane="${track}"]`) as HTMLElement;

/** Gives a clip the box it would have on screen, so a press knows its body from its edges. */
function place(id: string, start: number, duration: number): HTMLElement {
  const element = clip(id);
  element.getBoundingClientRect = () =>
    ({
      left: x(start),
      right: x(start + duration),
      width: x(duration),
      top: 0,
      height: LANE,
    }) as DOMRect;
  return element;
}

const undoLabel = () =>
  screen.getByRole('button', { name: /^Undo/ }).getAttribute('aria-label') ?? '';

describe('choosing several clips', () => {
  it('adds a clip with Shift and a click, and takes it away the same way', async () => {
    const { user, timeline } = open();
    await user.keyboard('{Shift>}');
    await user.click(clip('v3'));
    expect(selectedClipIds(timeline.getState().selection)).toEqual(['x2', 'v3']);
    await user.click(clip('x2'));
    await user.keyboard('{/Shift}');
    expect(selectedClipIds(timeline.getState().selection)).toEqual(['v3']);
  });

  it('chooses one clip again on a plain click', async () => {
    const { user, timeline } = open();
    act(() => timeline.getState().selectClips(['x1', 'x2']));
    await user.click(clip('v1'));
    expect(selectedClipIds(timeline.getState().selection)).toEqual(['v1']);
  });

  it('draws a box with Shift on an empty lane, choosing every clip it touches', async () => {
    const { user, timeline } = open();
    act(() => timeline.getState().select(null));
    await user.keyboard('{Shift>}');
    await user.pointer([
      {
        keys: '[MouseLeft>]',
        target: lane('text'),
        coords: { clientX: x(13), clientY: y('text') },
      },
      { coords: { clientX: x(16), clientY: y('video') } },
    ]);
    expect(document.querySelector('[data-select-box]')).not.toBeNull();
    await user.pointer({ keys: '[/MouseLeft]' });
    await user.keyboard('{/Shift}');
    expect(document.querySelector('[data-select-box]')).toBeNull();
    // 13s to 16s across Overlays and Video: v2 (8–15) and v3 (15–24); no text clip is there.
    expect(selectedClipIds(timeline.getState().selection).sort()).toEqual(['v2', 'v3']);
  });

  it('moves several chosen clips together when one of them is dragged', async () => {
    const { user, timeline } = open();
    act(() => timeline.getState().selectClips(['x1', 'x2']));
    const target = place('x2', 4, 8);
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { clientX: x(8), clientY: y('text') } },
      { coords: { clientX: x(10), clientY: y('text') } },
      { keys: '[/MouseLeft]' },
    ]);
    const starts = Object.fromEntries(
      timeline.getState().timeline.clips.map((item) => [item.id, item.start]),
    );
    expect(starts.x1).toBeCloseTo(2.3);
    expect(starts.x2).toBeCloseTo(6);
    await waitFor(() => expect(undoLabel()).toBe('Undo: Moved 2 clips'));
  });
});

describe('moving a clip to another track', () => {
  it('drops music onto the voiceover track, after what is there', async () => {
    const { user, timeline } = open();
    const target = place('m1', 0, 30);
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { clientX: x(10), clientY: y('music') } },
      { coords: { clientX: x(10), clientY: y('voice') } },
      { keys: '[/MouseLeft]' },
    ]);
    const moved = timeline.getState().timeline.clips.find((item) => item.id === 'm1');
    expect(moved).toMatchObject({ track: 'voice', start: 22 });
    await waitFor(() => expect(undoLabel()).toMatch(/^Undo: Moved .* to Voiceover$/));
  });

  it('keeps a clip on its track when dropped where it cannot go', async () => {
    const { user, timeline } = open();
    const target = place('m1', 0, 30);
    await user.pointer([
      { keys: '[MouseLeft>]', target, coords: { clientX: x(10), clientY: y('music') } },
      { coords: { clientX: x(10), clientY: y('caption') } },
      { keys: '[/MouseLeft]' },
    ]);
    expect(timeline.getState().timeline.clips.find((item) => item.id === 'm1')?.track).toBe(
      'music',
    );
  });
});

describe('a file dropped from the media', () => {
  const drop = (track: string, seconds: number, id: string) => {
    const data = new Map([['application/x-onclip-asset', id]]);
    const dataTransfer = {
      types: [...data.keys()],
      getData: (type: string) => data.get(type) ?? '',
      dropEffect: 'none',
    };
    // jsdom has no DragEvent, so the pointer's x is set on the event by hand.
    for (const make of [createEvent.dragOver, createEvent.drop]) {
      const event = make(lane(track), { dataTransfer });
      Object.defineProperty(event, 'clientX', { value: x(seconds) });
      fireEvent(lane(track), event);
    }
  };

  it('lands where it is let go, on its own track', () => {
    const { timeline } = open();
    drop('music', 31, 'a9');
    expect(timeline.getState().timeline.clips.at(-1)).toMatchObject({
      track: 'music',
      assetId: 'a9',
      start: 31,
    });
  });

  it('lands over the video when dropped on Overlays', () => {
    const { timeline } = open();
    drop('text', 14, 'p2');
    expect(timeline.getState().timeline.clips.at(-1)).toMatchObject({
      track: 'text',
      overlay: 'photo',
      start: 14,
    });
  });
});

describe('editing keys', () => {
  it('nudges the chosen clips a frame with Alt and an arrow, one undo for each press', async () => {
    const { user, timeline } = open();
    await user.keyboard('{Alt>}{ArrowRight}{ArrowRight}{/Alt}');
    expect(timeline.getState().timeline.clips.find((item) => item.id === 'x2')?.start).toBeCloseTo(
      4 + 2 / 30,
    );
    await waitFor(() =>
      expect(undoLabel()).toBe('Undo: Nudged Lina Moreau · Episode 4 later by 1 frame'),
    );
    await user.click(screen.getByRole('button', { name: /^Undo/ }));
    await waitFor(() =>
      expect(
        timeline.getState().timeline.clips.find((item) => item.id === 'x2')?.start,
      ).toBeCloseTo(4 + 1 / 30),
    );
  });

  it('nudges a second with Alt, Shift and an arrow', async () => {
    const { user, timeline } = open();
    await user.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    expect(timeline.getState().timeline.clips.find((item) => item.id === 'x2')?.start).toBe(5);
  });

  it('does not nudge a clip on a locked track', async () => {
    const { user, timeline } = open();
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        tracks: { ...state.timeline.tracks, text: { ...state.timeline.tracks.text, locked: true } },
      });
    });
    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(timeline.getState().timeline.clips.find((item) => item.id === 'x2')?.start).toBe(4);
  });

  it('deletes and closes the gap on the clip’s own track with Shift+Delete', async () => {
    const { user, timeline } = open();
    act(() => timeline.getState().selectClip('v2'));
    await user.keyboard('{Shift>}{Delete}{/Shift}');
    const video = timeline
      .getState()
      .timeline.clips.filter((item) => item.track === 'video')
      .map((item) => [item.id, item.start]);
    expect(video).toEqual([
      ['v1', 0],
      ['v3', 8],
      ['v4', 17],
    ]);
    // The other tracks stay where they were.
    expect(timeline.getState().timeline.clips.find((item) => item.id === 'x2')?.start).toBe(4);
    await waitFor(() => expect(undoLabel()).toMatch(/and closed the gap$/));
  });

  it('copies, then pastes at the playhead and chooses the copy', async () => {
    const { user, timeline } = open();
    await user.keyboard('{Control>}c{/Control}');
    act(() => timeline.getState().seek(20));
    await user.keyboard('{Control>}v{/Control}');
    const texts = timeline.getState().timeline.clips.filter((item) => item.track === 'text');
    expect(texts).toHaveLength(3);
    const pasted = selectedClipIds(timeline.getState().selection);
    expect(pasted).toHaveLength(1);
    expect(texts.find((item) => item.id === pasted[0])?.start).toBe(20);
  });

  it('cuts the chosen clips, and pastes them back', async () => {
    const { user, timeline } = open();
    await user.keyboard('{Control>}x{/Control}');
    expect(timeline.getState().timeline.clips.some((item) => item.id === 'x2')).toBe(false);
    await user.keyboard('{Control>}v{/Control}');
    expect(timeline.getState().timeline.clips.filter((item) => item.track === 'text')).toHaveLength(
      2,
    );
  });
});

describe('markers', () => {
  it('adds a marker at the playhead with M, shown on the ruler', async () => {
    const { user, timeline } = open();
    await user.keyboard('m');
    expect(timeline.getState().timeline.markers).toMatchObject([{ time: 7, label: 'Marker 1' }]);
    expect(screen.getByRole('button', { name: 'Marker 1, 0:07' })).toBeInTheDocument();
    // A second press in the same place adds nothing.
    await user.keyboard('m');
    expect(timeline.getState().timeline.markers).toHaveLength(1);
  });

  it('goes to the next marker with Shift+M and the one before with Alt+M', async () => {
    const { user, timeline } = open();
    act(() => timeline.getState().seek(3));
    await user.keyboard('m');
    act(() => timeline.getState().seek(12));
    await user.keyboard('m');
    act(() => timeline.getState().seek(0));
    await user.keyboard('{Shift>}m{/Shift}');
    expect(timeline.getState().time).toBe(3);
    await user.keyboard('{Shift>}m{/Shift}');
    expect(timeline.getState().time).toBe(12);
    await user.keyboard('{Alt>}m{/Alt}');
    expect(timeline.getState().time).toBe(3);
  });

  it('deletes a marker from its menu on a right-click', async () => {
    const { user, timeline } = open();
    await user.keyboard('m');
    await user.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('button', { name: 'Marker 1, 0:07' }),
    });
    const menu = await screen.findByRole('menu', { name: 'Marker 1' });
    await user.click(within(menu).getByRole('menuitem', { name: 'Delete' }));
    expect(timeline.getState().timeline.markers).toEqual([]);
  });

  it('chooses a marker on a press; Alt and an arrow nudge it, Delete takes it away', async () => {
    const { user, timeline } = open();
    await user.keyboard('m');
    const flag = screen.getByRole('button', { name: 'Marker 1, 0:07' });
    await user.click(flag);
    expect(timeline.getState().selection).toEqual({
      kind: 'marker',
      id: timeline.getState().timeline.markers[0]?.id,
    });
    expect(screen.getByRole('button', { name: 'Marker 1, 0:07' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.keyboard('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    expect(timeline.getState().timeline.markers[0]?.time).toBe(8);
    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(timeline.getState().timeline.markers[0]?.time).toBeCloseTo(8 - 1 / 30);
    await user.keyboard('{Delete}');
    expect(timeline.getState().timeline.markers).toEqual([]);
    expect(timeline.getState().selection).toBeNull();
  });

  it('moves the playhead to a marker pressed on the ruler', async () => {
    const { user, timeline } = open();
    await user.keyboard('m');
    act(() => timeline.getState().seek(20));
    await user.click(screen.getByRole('button', { name: 'Marker 1, 0:07' }));
    expect(timeline.getState().time).toBe(7);
  });
});

describe('J, K and L', () => {
  it('plays forward faster on each L, backward on J, and stops on K', async () => {
    const { user, timeline } = open();
    await user.keyboard('l');
    expect(timeline.getState()).toMatchObject({ playing: true, rate: 1 });
    await user.keyboard('l');
    expect(timeline.getState().rate).toBe(2);
    await user.keyboard('l');
    expect(timeline.getState().rate).toBe(4);
    await user.keyboard('k');
    expect(timeline.getState()).toMatchObject({ playing: false, rate: 0 });
    await user.keyboard('j');
    expect(timeline.getState()).toMatchObject({ playing: true, rate: -1 });
  });

  it('steps a frame with K held and J or L', async () => {
    const { user, timeline } = open();
    await user.keyboard('{k>}l{/k}');
    expect(timeline.getState()).toMatchObject({ playing: false });
    expect(timeline.getState().time).toBeCloseTo(7 + 1 / 30);
    await user.keyboard('{k>}jj{/k}');
    expect(timeline.getState().time).toBeCloseTo(7 - 1 / 30);
  });
});

describe('for an agent', () => {
  const agent = createAgent();

  it('takes the slice 2 steps on the timeline, each recorded for undo', async () => {
    const { timeline } = open();
    const result = await act(() =>
      agent.act({
        steps: [
          { ref: 'Timeline', action: 'selectMany', args: [['x1', 'x2']] },
          { ref: 'Timeline', action: 'nudge', args: [1] },
          { ref: 'Timeline', action: 'rippleDelete', args: ['v2'] },
          { ref: 'Timeline', action: 'set', args: ['m1', 'volume', 40] },
          { ref: 'Timeline', action: 'moveToTrack', args: ['m1', 'voice'] },
          { ref: 'Timeline', action: 'addMarker', args: [5] },
          { ref: 'Timeline', action: 'setTrack', args: ['text', 'locked', true] },
          { ref: 'Timeline', action: 'setRate', args: [-2] },
        ],
      }),
    );
    expect(result.ok, result.error?.message).toBe(true);
    const state = timeline.getState();
    const byId = (id: string) => state.timeline.clips.find((item) => item.id === id);
    expect(byId('x1')?.start).toBeCloseTo(1.3);
    expect(byId('x2')?.start).toBe(5);
    expect(byId('v2')).toBeUndefined();
    expect(byId('v3')?.start).toBe(8);
    expect(byId('m1')).toMatchObject({ track: 'voice', volume: 40 });
    expect(state.timeline.markers).toMatchObject([{ time: 5 }]);
    expect(state.timeline.tracks.text.locked).toBe(true);
    expect(state).toMatchObject({ playing: true, rate: -2 });
  });

  it('is told why a step cannot be taken', async () => {
    open();
    const result = await act(() =>
      agent.act({ steps: [{ ref: 'Timeline', action: 'set', args: ['m1', 'size', 3] }] }),
    );
    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/has no size/);
  });
});

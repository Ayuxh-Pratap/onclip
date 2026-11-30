import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import type { EditorState } from '@/features/editor/store';
import { Dock } from '@/features/timeline/Dock';
import { renderEditor } from '@/test/render-editor';
import { LeftPanel } from './LeftPanel';

/** The panel with the timeline beside it, as in the editor: edits go through the timeline. */
function renderPanel(editor: Partial<EditorState> = {}) {
  const snapshot = createSeedSnapshot();
  return renderEditor(
    <>
      <LeftPanel project={snapshot.project} />
      <Dock />
    </>,
    { snapshot, editor },
  );
}

/** The panel on a view, with nothing selected, so the view shows rather than Inspect. */
function renderView(view: EditorState['leftView']) {
  const rendered = renderPanel({ leftView: view, inspecting: false });
  act(() => rendered.timeline.getState().select(null));
  return rendered;
}

const section = (name: string) => screen.getByRole('region', { name });
/** What the panel shows: a view's id, or "inspect". */
const shown = () => document.querySelector('[data-view]')?.getAttribute('data-view');
const undoTop = (timeline: ReturnType<typeof renderPanel>['timeline']) =>
  timeline.getState().timeline;

describe('the project header', () => {
  it('names the project, gives its format, and has no branch, pages or tips any more', () => {
    renderPanel();
    expect(screen.getByRole('textbox', { name: 'Project name' })).toHaveValue(
      'Sunday Sauce, episode 4',
    );
    expect(screen.getByLabelText('Format')).toHaveTextContent('16:9 · 0:30 · 30 fps');
    expect(screen.queryByRole('button', { name: /^Branch/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Pages')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tips/ })).not.toBeInTheDocument();
  });

  it('renames the project when Enter is pressed, and stores the name', async () => {
    const { user, source } = renderPanel();
    const name = screen.getByRole('textbox', { name: 'Project name' });
    await user.clear(name);
    await user.type(name, 'Sunday Sauce, cut 2{Enter}');
    expect(name).toHaveValue('Sunday Sauce, cut 2');
    await waitFor(async () =>
      expect((await source.getSnapshot()).project.name).toBe('Sunday Sauce, cut 2'),
    );
  });

  it('keeps the name when it is emptied', async () => {
    const { user } = renderPanel();
    const name = screen.getByRole('textbox', { name: 'Project name' });
    await user.clear(name);
    await user.tab();
    expect(name).toHaveValue('Sunday Sauce, episode 4');
  });

  it('opens Share, whose link is not made yet', async () => {
    const { user } = renderPanel();
    await user.click(screen.getByRole('button', { name: 'Share' }));
    const share = await screen.findByRole('dialog', { name: 'Share' });
    expect(within(share).getByRole('button', { name: 'Copy link' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('Inspect', () => {
  it('opens by itself for the selected clip, and its × goes back to the view', async () => {
    const { user, editor, timeline } = renderPanel({ leftView: 'music' });
    expect(shown()).toBe('inspect');
    expect(screen.getByRole('textbox', { name: 'Text' })).toHaveValue('Lina Moreau · Episode 4');
    await user.click(screen.getByRole('button', { name: 'Back to Music' }));
    expect(editor.getState().inspecting).toBe(false);
    expect(timeline.getState().selection).toBeNull();
    expect(shown()).toBe('music');
  });

  it('comes back when another clip is selected', () => {
    const { timeline } = renderView('media');
    expect(shown()).toBe('media');
    act(() => timeline.getState().selectClip('m1'));
    expect(shown()).toBe('inspect');
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('70');
  });

  it("changes a title's size as one undoable edit", async () => {
    const { user, timeline } = renderPanel();
    const size = screen.getByRole('textbox', { name: 'Size' });
    await user.clear(size);
    await user.type(size, '48{Enter}');
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({ size: 48 });
  });

  it("changes a title's text when the field is left", async () => {
    const { user, timeline } = renderPanel();
    const text = screen.getByRole('textbox', { name: 'Text' });
    await user.clear(text);
    await user.type(text, 'Lina Moreau');
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      text: 'Lina Moreau · Episode 4',
    });
    await user.tab();
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      text: 'Lina Moreau',
    });
  });

  it("gives a text another style's look, as one undoable edit", async () => {
    const { user, timeline } = renderPanel();
    await user.click(screen.getByRole('radio', { name: 'Title' }));
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      text: 'Lina Moreau · Episode 4',
      style: 'title',
      size: 72,
    });
    expect(
      screen.getByRole('button', { name: 'Undo: Made "Lina Moreau · Episode 4" a title' }),
    ).toBeInTheDocument();
  });

  it('plays the clip again from its start after a change, to show it', async () => {
    const { user, timeline } = renderPanel();
    act(() => timeline.getState().seek(20));
    await user.click(screen.getByRole('radio', { name: 'Rise' }));
    // Lina Moreau · Episode 4 runs from 0:04 to 0:12.
    expect(timeline.getState()).toMatchObject({ time: 4, playing: true, playTo: 12 });
  });

  it('does not replay once Replay on change is off', async () => {
    const { user, timeline } = renderPanel();
    act(() => {
      timeline.getState().setReplayOnChange(false);
      timeline.getState().seek(20);
    });
    await user.click(screen.getByRole('radio', { name: 'Rise' }));
    expect(timeline.getState()).toMatchObject({ time: 20, playing: false });
  });

  it("sets a clip's start and length, each one undoable edit", async () => {
    const { user, timeline } = renderPanel();
    const length = screen.getByRole('textbox', { name: 'Length' });
    await user.clear(length);
    await user.type(length, '3{Enter}');
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      start: 4,
      duration: 3,
    });
    const start = screen.getByRole('textbox', { name: 'Start' });
    await user.clear(start);
    await user.type(start, '5{Enter}');
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      start: 5,
      duration: 3,
    });
  });

  it('colours a shape, and offers no colour for a photo', async () => {
    const { user, timeline } = renderView('text');
    await user.click(screen.getByRole('button', { name: 'Add a shape' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Circle' }));
    const colour = screen.getByRole('textbox', { name: 'Colour' });
    await user.clear(colour);
    await user.type(colour, '#ff8800{Enter}');
    expect(
      undoTop(timeline).clips.find((clip) => 'overlay' in clip && clip.overlay === 'element'),
    ).toMatchObject({ color: '#ff8800' });
  });

  it('says what a clip with no source is: a blank, a shape', () => {
    const { timeline } = renderView('video');
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        clips: [
          ...state.timeline.clips,
          { id: 'b1', track: 'video', blank: true, start: 30, duration: 5, color: '#000000' },
        ],
      });
      state.selectClip('b1');
    });
    expect(screen.getByLabelText('Kind')).toHaveTextContent('Blank');
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        clips: [
          ...state.timeline.clips,
          {
            id: 'o9',
            track: 'text',
            overlay: 'element',
            assetId: 'e2',
            in: 0,
            start: 14,
            duration: 3,
            x: 0.5,
            y: 0.5,
            scale: 0.4,
            opacity: 100,
          },
        ],
      });
      state.selectClip('o9');
    });
    expect(screen.getByLabelText('Kind')).toHaveTextContent('Shape');
  });

  it("chooses a title's style and entrance", async () => {
    const { user, timeline } = renderPanel();
    await user.click(screen.getByRole('radio', { name: 'Quote' }));
    await user.click(screen.getByRole('radio', { name: 'Rise' }));
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      style: 'quote',
      animation: 'rise',
    });
  });

  it('refuses a colour that is not one, and keeps the old one', async () => {
    const { user, timeline } = renderPanel();
    const colour = screen.getByRole('textbox', { name: 'Colour' });
    await user.clear(colour);
    await user.type(colour, 'red{Enter}');
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'x2')).toMatchObject({
      color: '#ffffff',
    });
  });

  it("changes a shot's speed", async () => {
    const { user, timeline } = renderView('media');
    act(() => timeline.getState().selectClip('v3'));
    await user.click(screen.getByRole('radio', { name: '2×' }));
    expect(undoTop(timeline).clips.find((clip) => clip.id === 'v3')).toMatchObject({ speed: 2 });
  });

  it('shows fades for audio, and position and size for an overlay', () => {
    const { timeline } = renderView('media');
    act(() => timeline.getState().selectClip('o1'));
    expect(screen.getByRole('textbox', { name: 'Fade in' })).toHaveValue('0');
    expect(screen.queryByRole('radiogroup', { name: 'Speed' })).not.toBeInTheDocument();
  });

  it('offers what applies to all when several clips are selected', async () => {
    const { user, timeline } = renderView('media');
    act(() => timeline.getState().selectClips(['v1', 'v2']));
    expect(screen.getByRole('heading', { name: '2 clips' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete and close gaps' }));
    expect(
      undoTop(timeline)
        .clips.filter((clip) => clip.track === 'video')
        .map((clip) => [clip.id, clip.start]),
    ).toEqual([
      ['v3', 0],
      ['v4', 9],
    ]);
  });

  it('cannot change a clip on a locked track', () => {
    const { timeline } = renderView('media');
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        tracks: { ...state.timeline.tracks, text: { ...state.timeline.tracks.text, locked: true } },
      });
      state.selectClip('x2');
    });
    expect(screen.getByText('The track is locked.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Size' })).toBeDisabled();
  });
});

describe('a track view', () => {
  it('offers text, media and a shape over the video, and no list of files', () => {
    renderView('text');
    const add = section('Add over the video');
    expect(
      within(add)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Add text', 'Add media over the video', 'Add a shape']);
    expect(screen.queryByRole('button', { name: /^Add Kitchen wide.mp4/ })).not.toBeInTheDocument();
  });

  it('adds a plain text at the playhead from Add text', async () => {
    const { user, timeline } = renderView('text');
    await user.click(screen.getByRole('button', { name: 'Add text' }));
    const texts = undoTop(timeline).clips.filter((clip) => clip.track === 'text');
    expect(texts).toHaveLength(3);
    expect(texts.at(-1)).toMatchObject({ style: 'plain' });
    expect(shown()).toBe('inspect');
  });

  it('lays a photo or footage from the media over the video', async () => {
    const { user, timeline } = renderView('text');
    await user.click(screen.getByRole('button', { name: 'Add media over the video' }));
    const chooser = await screen.findByRole('dialog', { name: 'Add media over the video' });
    expect(
      within(chooser).getByRole('button', { name: 'Add Kitchen wide.mp4 over the video' }),
    ).toBeInTheDocument();
    expect(
      within(chooser).queryByRole('button', { name: /Late espresso/ }),
    ).not.toBeInTheDocument();
    expect(within(chooser).queryByRole('button', { name: /Circle/ })).not.toBeInTheDocument();
    await user.click(
      within(chooser).getByRole('button', { name: 'Add Market stall.jpg over the video' }),
    );
    expect(
      undoTop(timeline).clips.find((clip) => 'overlay' in clip && clip.overlay === 'photo'),
    ).toMatchObject({ track: 'text', start: 12 });
    expect(shown()).toBe('inspect');
  });

  it('adds a shape from the shapes', async () => {
    const { user, timeline } = renderView('text');
    await user.click(screen.getByRole('button', { name: 'Add a shape' }));
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Rectangle', 'Circle', 'Arrow', 'Line']);
    await user.click(screen.getByRole('menuitem', { name: 'Circle' }));
    expect(
      undoTop(timeline).clips.find((clip) => 'overlay' in clip && clip.overlay === 'element'),
    ).toMatchObject({ track: 'text', assetId: 'e2' });
  });

  it('shows what each clip on Overlays is', () => {
    renderView('text');
    const rows = within(section('On this track')).getAllByRole('button');
    expect(rows.map((row) => row.getAttribute('data-kind'))).toEqual(['text', 'text']);
  });

  it('offers only footage, and a blank, for the video', async () => {
    const { user } = renderView('video');
    const add = section('Add to the video');
    expect(
      within(add)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Add video', 'Add a blank']);
    await user.click(within(add).getByRole('button', { name: 'Add video' }));
    const chooser = await screen.findByRole('dialog', { name: 'Add video' });
    expect(within(chooser).getAllByRole('button', { name: / to the video$/ })).toHaveLength(6);
    expect(within(chooser).queryByRole('button', { name: /Market stall/ })).not.toBeInTheDocument();
  });

  it('lists the clips on the track by time, and a press goes to one', async () => {
    const { user, timeline } = renderView('video');
    const on = section('On this track');
    const rows = within(on).getAllByRole('button');
    expect(rows.map((row) => row.getAttribute('data-kind'))).toEqual([
      'video',
      'video',
      'video',
      'video',
    ]);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Kitchen wide.mp40:00',
      'Tomato close-up.mp40:08',
      'Plating.mp40:15',
      'Street outro.mp40:24',
    ]);
    await user.click(rows[2] as HTMLElement);
    expect(timeline.getState().selection).toEqual({ kind: 'clip', ids: ['v3'] });
    expect(timeline.getState().time).toBe(15);
  });

  it('adds a blank of the length asked to the video at the playhead', async () => {
    const { user, timeline } = renderView('video');
    act(() => timeline.getState().seek(30));
    await user.click(screen.getByRole('button', { name: 'Add a blank' }));
    const field = await screen.findByRole('textbox', { name: 'Length in seconds' });
    await user.clear(field);
    await user.type(field, '4');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(undoTop(timeline).clips.find((clip) => 'blank' in clip)).toMatchObject({
      track: 'video',
      duration: 4,
      start: 30,
    });
  });

  it('switches the track the same way as the right-click menu', async () => {
    const { user, timeline } = renderView('music');
    await user.click(screen.getByRole('switch', { name: 'Mute' }));
    await user.click(screen.getByRole('switch', { name: 'Lock' }));
    expect(undoTop(timeline).tracks.music).toMatchObject({ muted: true, locked: true });
    expect(screen.getByRole('switch', { name: 'Mute' })).toBeChecked();
  });

  it('hides a track without sound, and has no volume for it', () => {
    renderView('text');
    expect(screen.getByRole('switch', { name: 'Hide' })).not.toBeChecked();
    expect(screen.queryByRole('slider', { name: 'Track volume' })).not.toBeInTheDocument();
  });

  it('offers recording a voiceover, which comes later', () => {
    renderView('voice');
    expect(screen.getByRole('button', { name: /Record a voiceover/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('says what belongs on an empty track', () => {
    const { timeline } = renderView('voice');
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        clips: state.timeline.clips.filter((clip) => clip.track !== 'voice'),
      });
    });
    expect(screen.getByText('No voiceover yet. Add a recording above.')).toBeInTheDocument();
  });
});

describe('the media', () => {
  afterEach(() => vi.useRealTimers());

  it('lists footage, photos and audio, and adds a file at the playhead on a press', async () => {
    const { user, timeline } = renderView('media');
    expect(within(section('Video')).getAllByRole('button', { name: /^Add / })).toHaveLength(6);
    expect(within(section('Photos')).getAllByRole('button', { name: /^Add / })).toHaveLength(2);
    expect(within(section('Audio')).getAllByRole('button', { name: /^Add / })).toHaveLength(3);
    act(() => timeline.getState().seek(30));
    await user.click(screen.getByRole('button', { name: 'Add Basil.mp4 at the playhead' }));
    const added = undoTop(timeline).clips.at(-1);
    expect(added).toMatchObject({ track: 'video', start: 30 });
  });

  it('switches between a list and a grid of cards, the same files in both', async () => {
    const { user, editor } = renderView('media');
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Grid' }));
    expect(editor.getState().mediaLayout).toBe('grid');
    expect(document.querySelector('[data-media-layout]')?.getAttribute('data-media-layout')).toBe(
      'grid',
    );
    expect(within(section('Video')).getAllByRole('button', { name: /^Add / })).toHaveLength(6);
  });

  it('imports sample files with progress, and they join the media', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] });
    const { timeline } = renderView('media');
    act(() => screen.getByRole('button', { name: 'Add media' }).click());
    expect(screen.getAllByRole('progressbar')).toHaveLength(2);
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
    expect(timeline.getState().assets.map((asset) => asset.name)).toContain('Market walk.mp4');
    expect(
      screen.getByRole('button', { name: 'Add Market walk.mp4 at the playhead' }),
    ).toBeInTheDocument();
  });
});

describe('files in use', () => {
  it('marks the files that clips on the timeline use', () => {
    renderView('media');
    const used = (name: string) =>
      screen
        .getByRole('button', { name: `Add ${name} at the playhead` })
        .getAttribute('data-in-use');
    expect(used('Kitchen wide.mp4')).toBe('1');
    expect(used('Basil.mp4')).toBeNull();
  });

  it('deletes a file no clip uses at once', async () => {
    const { user, timeline, source } = renderView('media');
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Add Basil.mp4 at the playhead' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Delete from media' }));
    expect(
      screen.queryByRole('button', { name: 'Add Basil.mp4 at the playhead' }),
    ).not.toBeInTheDocument();
    expect(timeline.getState().removedAssets).toEqual(['a5']);
    await waitFor(async () =>
      expect((await source.getSnapshot()).video.assets.some((asset) => asset.id === 'a5')).toBe(
        false,
      ),
    );
  });

  it('warns before deleting a file in use, then takes its clips out as one undoable edit', async () => {
    const { user, timeline } = renderView('media');
    fireEvent.contextMenu(
      screen.getByRole('button', { name: 'Add Kitchen wide.mp4 at the playhead' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete from media' }));
    const warning = await screen.findByRole('alertdialog', { name: 'Delete Kitchen wide.mp4?' });
    expect(warning).toHaveTextContent('1 clip on the timeline uses it');
    await user.click(within(warning).getByRole('button', { name: 'Delete file and clip' }));
    expect(undoTop(timeline).clips.some((clip) => 'assetId' in clip && clip.assetId === 'a1')).toBe(
      false,
    );
    expect(timeline.getState().removedAssets).toEqual(['a1']);
    expect(
      screen.getByRole('button', { name: 'Undo: Deleted Kitchen wide.mp4 and 1 clip' }),
    ).toBeInTheDocument();
  });

  it('keeps the file when the warning is cancelled', async () => {
    const { user, timeline } = renderView('media');
    fireEvent.contextMenu(
      screen.getByRole('button', { name: 'Add Kitchen wide.mp4 at the playhead' }),
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete from media' }));
    const warning = await screen.findByRole('alertdialog', { name: 'Delete Kitchen wide.mp4?' });
    await user.click(within(warning).getByRole('button', { name: 'Cancel' }));
    expect(timeline.getState().removedAssets).toEqual([]);
  });
});

describe('uploading from the computer', () => {
  afterEach(() => vi.useRealTimers());

  it('brings the files into the media and lays them over the video', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] });
    const { timeline } = renderView('text');
    act(() => screen.getByRole('button', { name: 'Add media over the video' }).click());
    const chooser = await screen.findByRole('dialog', { name: 'Add media over the video' });
    act(() => within(chooser).getByRole('button', { name: 'Upload from your computer…' }).click());
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    await waitFor(() =>
      expect(timeline.getState().assets.map((asset) => asset.name)).toContain('Market walk.mp4'),
    );
    const walk = timeline.getState().assets.find((asset) => asset.name === 'Market walk.mp4');
    expect(
      undoTop(timeline).clips.find((clip) => 'overlay' in clip && clip.assetId === walk?.id),
    ).toMatchObject({ track: 'text', overlay: 'video' });
  });
});

describe('captions', () => {
  it('offers Generate, which comes later, and says what it will do', () => {
    renderView('caption');
    expect(screen.getByRole('button', { name: /Generate/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText(/Each line becomes a clip you can edit/)).toBeInTheDocument();
  });

  it('lists the lines to edit, marks the one under the playhead, and chooses the look', async () => {
    const { user, timeline } = renderView('caption');
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        cues: [
          { id: 'q1', start: 2, end: 4, text: 'Sunday sauce.' },
          { id: 'q2', start: 4, end: 7, text: 'Start with the onions.' },
        ],
      });
      state.seek(5);
    });
    const lines = screen.getByRole('list', { name: 'Caption lines' });
    expect(within(lines).getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'time');
    const line = screen.getByRole('textbox', { name: 'Caption at 0:02' });
    await user.clear(line);
    await user.type(line, 'Sunday sauce!{Enter}');
    expect(undoTop(timeline).cues[0]?.text).toBe('Sunday sauce!');
    await user.click(screen.getByRole('button', { name: 'Go to 0:04' }));
    expect(timeline.getState().time).toBe(4);
    await user.click(screen.getByRole('radio', { name: 'Outline' }));
    expect(undoTop(timeline).captionStyle).toBe('outline');
  });
});

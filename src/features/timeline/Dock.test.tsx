import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderEditor } from '@/test/render-editor';
import { Dock } from './Dock';

const bar = (name: string) => screen.getByRole('group', { name });

describe('the dock bar', () => {
  it('groups its controls: transport, history, tools, edits and view', () => {
    renderEditor(<Dock />);
    const names = (group: string) =>
      within(bar(group))
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));
    expect(names('Transport')).toEqual(['Go to start', 'Play', 'Go to end']);
    expect(names('History')).toEqual(['Undo', 'Redo']);
    expect(names('Timeline tools')).toEqual(['Select', 'Cut', 'Pan']);
    expect(names('Edit')).toEqual(['Split at playhead', 'Duplicate clip', 'Delete clip']);
    expect(within(bar('Transport')).getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(within(bar('View')).getByRole('button', { name: 'Snap' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(bar('View')).getByRole('button', { name: 'Loop' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('has nothing to undo yet, and keeps disabled controls reachable for their tooltips', () => {
    renderEditor(<Dock />);
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo).toHaveAttribute('aria-disabled', 'true');
    expect(undo).not.toHaveAttribute('disabled');
  });

  it('asks a person before an agent deletes', () => {
    renderEditor(<Dock />);
    expect(screen.getByRole('button', { name: 'Delete clip' })).toHaveAttribute(
      'data-agent-confirm',
      'Delete the selected clip',
    );
  });

  it('plays and pauses', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(timeline.getState().playing).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(timeline.getState().playing).toBe(false);
  });

  it('goes to the start and the end', async () => {
    const { user } = renderEditor(<Dock />);
    await user.click(screen.getByRole('button', { name: 'Go to end' }));
    expect(screen.getByLabelText('Timecode')).toHaveTextContent('00:30.00 / 00:30.00');
    await user.click(screen.getByRole('button', { name: 'Go to start' }));
    expect(screen.getByLabelText('Timecode')).toHaveTextContent('00:00.00 / 00:30.00');
  });

  it('zooms in and out a step at a time, and names its slider', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(timeline.getState().zoom).toBe(38);
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(timeline.getState().zoom).toBe(30);
    expect(screen.getByRole('slider', { name: 'Timeline zoom' })).toHaveValue('30');
  });

  it('chooses the timeline tool from the bar', async () => {
    const { user, editor } = renderEditor(<Dock />);
    await user.click(screen.getByRole('button', { name: 'Cut' }));
    expect(editor.getState().tool).toBe('blade');
  });

  it('duplicates the selected clip and labels the undo after it', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    await user.click(screen.getByRole('button', { name: 'Duplicate clip' }));
    expect(timeline.getState().timeline.clips.filter((clip) => clip.track === 'text')).toHaveLength(
      3,
    );
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Undo: Duplicated Lina Moreau · Episode 4' }),
      ).toBeInTheDocument(),
    );
  });
});

describe('replay on change', () => {
  it('is a switch in the bar, on at first', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    const replay = within(bar('View')).getByRole('button', { name: 'Replay on change' });
    expect(replay).toHaveAttribute('aria-pressed', 'true');
    await user.click(replay);
    expect(timeline.getState().replayOnChange).toBe(false);
  });
});

describe('the clips on Overlays', () => {
  it('show what each is: a text, a photo, footage or a shape', () => {
    const { timeline } = renderEditor(<Dock />);
    const over = (
      id: string,
      overlay: 'photo' | 'video' | 'element',
      assetId: string,
      start: number,
    ) => ({
      id,
      track: 'text' as const,
      overlay,
      assetId,
      in: 0,
      start,
      duration: 2,
      x: 0.5,
      y: 0.5,
      scale: 0.4,
      opacity: 100,
    });
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        clips: [
          ...state.timeline.clips,
          over('o7', 'photo', 'p1', 12),
          over('o8', 'video', 'a5', 15),
          over('o9', 'element', 'e2', 18),
        ],
      });
    });
    const kind = (id: string) =>
      document.querySelector(`[data-clip="${id}"]`)?.getAttribute('data-kind');
    expect(['x1', 'o7', 'o8', 'o9'].map(kind)).toEqual(['text', 'photo', 'video', 'shape']);
    const icon = (id: string) =>
      document.querySelector(`[data-clip="${id}"] svg`)?.getAttribute('class');
    expect(icon('x1')).toContain('lucide-type');
    expect(icon('o7')).toContain('lucide-image');
    expect(icon('o8')).toContain('lucide-film');
    expect(icon('o9')).toContain('lucide-shapes');
  });
});

describe("the bar's layout", () => {
  it('puts the timecode and the edits at the start, play in the middle, and the view at the end', () => {
    renderEditor(<Dock />);
    const zone = (name: string) => document.querySelector(`[data-zone="${name}"]`) as HTMLElement;
    expect(within(zone('start')).getByLabelText('Timecode')).toBeInTheDocument();
    expect(within(zone('start')).getByRole('group', { name: 'History' })).toBeInTheDocument();
    expect(within(zone('middle')).getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(within(zone('end')).getByRole('group', { name: 'View' })).toBeInTheDocument();
  });

  it("changes the timeline's width: between the panels, under the left panel, full", async () => {
    const { user, editor } = renderEditor(<Dock />);
    expect(editor.getState().dockSpan).toBe('between');
    await user.click(screen.getByRole('button', { name: /^Timeline between the panels/ }));
    expect(editor.getState().dockSpan).toBe('left');
    await user.click(screen.getByRole('button', { name: /^Timeline under the left panel/ }));
    expect(editor.getState().dockSpan).toBe('full');
    await user.click(screen.getByRole('button', { name: /^Timeline full width/ }));
    expect(editor.getState().dockSpan).toBe('between');
  });
});

describe('the tracks', () => {
  it('shows the five tracks as icons, top to bottom', () => {
    renderEditor(<Dock />);
    const heads = document.querySelector('[data-track-heads]') as HTMLElement;
    expect(
      within(heads)
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual(['Overlays', 'Video', 'Voiceover', 'Music', 'Captions']);
  });

  it("opens a track's view in the left panel from its +, instead of a menu", async () => {
    const { user, editor } = renderEditor(<Dock />);
    const add = screen.getByRole('button', { name: 'Add music' });
    expect(add).not.toHaveAttribute('aria-haspopup');
    await user.click(add);
    expect(editor.getState().leftView).toBe('music');
    await user.click(screen.getByRole('button', { name: 'Add over the video' }));
    expect(editor.getState().leftView).toBe('text');
  });

  it('mutes and locks a track from the menu on a right-click, as edits that undo', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    const music = screen.getByRole('group', { name: 'Music' });
    await user.pointer({ keys: '[MouseRight]', target: music });
    const menu = await screen.findByRole('menu', { name: 'Music track' });
    await user.click(within(menu).getByRole('menuitemcheckbox', { name: 'Mute' }));
    expect(timeline.getState().timeline.tracks.music.muted).toBe(true);
    await user.click(within(menu).getByRole('menuitemcheckbox', { name: 'Lock' }));
    expect(timeline.getState().timeline.tracks.music.locked).toBe(true);
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo: Locked Music' })).toBeInTheDocument(),
    );
  });

  it('hides a track without sound instead of muting it', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    await user.pointer({
      keys: '[MouseRight]',
      target: screen.getByRole('group', { name: 'Overlays' }),
    });
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Hide' }));
    expect(timeline.getState().timeline.tracks.text.hidden).toBe(true);
  });
});

describe('a clip', () => {
  it('is a toggle named by its content and its times, pressed while selected', () => {
    renderEditor(<Dock />);
    expect(screen.getByRole('button', { name: 'Plating.mp4, 0:15 to 0:24' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(
      screen.getByRole('button', { name: 'Lina Moreau · Episode 4, 0:04 to 0:12' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('is selected from the keyboard and stays selected when pressed again', async () => {
    const { user, timeline } = renderEditor(<Dock />);
    const plating = screen.getByRole('button', { name: 'Plating.mp4, 0:15 to 0:24' });
    act(() => plating.focus());
    await user.keyboard('{Enter}');
    expect(timeline.getState().selection).toEqual({ kind: 'clip', ids: ['v3'] });
    await user.keyboard('{Enter}');
    expect(plating).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows where captions go while there are none', () => {
    renderEditor(<Dock />);
    expect(screen.getByText('No captions. Generate them from the voiceover.')).toBeInTheDocument();
  });
});

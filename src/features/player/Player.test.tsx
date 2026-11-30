import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import { renderEditor } from '@/test/render-editor';
import { Player } from './Player';

const NAME = 'Sunday Sauce, episode 4';

describe('the player', () => {
  it('is a named region with the project, its format and its size above the frame', () => {
    renderEditor(<Player projectName={NAME} />);
    expect(screen.getByRole('region', { name: 'Player' })).toBeInTheDocument();
    expect(screen.getByText(NAME)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Aspect ratio' })).toHaveTextContent('16:9');
    expect(screen.getByText('1920 × 1080')).toBeInTheDocument();
  });

  it('shows the shot under the playhead and the titles that play then', () => {
    const { timeline } = renderEditor(<Player projectName={NAME} />);
    expect(screen.getByRole('img', { name: 'Shot: Kitchen wide.mp4' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lina Moreau · Episode 4, in the player' }),
    ).toHaveAttribute('aria-pressed', 'true');
    act(() => timeline.getState().seek(1));
    expect(screen.getByRole('button', { name: 'Sunday Sauce, in the player' })).toBeInTheDocument();
    act(() => timeline.getState().seek(16));
    expect(screen.getByRole('img', { name: 'Shot: Plating.mp4' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /in the player/ })).not.toBeInTheDocument();
  });

  it('leaves out a hidden track', () => {
    const { timeline } = renderEditor(<Player projectName={NAME} />);
    act(() => {
      const state = timeline.getState();
      state.setTimeline({
        ...state.timeline,
        tracks: { ...state.timeline.tracks, text: { ...state.timeline.tracks.text, hidden: true } },
      });
    });
    expect(screen.queryByRole('button', { name: /in the player/ })).not.toBeInTheDocument();
  });

  it('selects a title pressed in the player', async () => {
    const { user, timeline } = renderEditor(<Player projectName={NAME} />);
    act(() => timeline.getState().seek(1));
    await user.click(screen.getByRole('button', { name: 'Sunday Sauce, in the player' }));
    expect(timeline.getState().selection).toEqual({ kind: 'clip', ids: ['x1'] });
  });

  it('draws titles as plain text in Preview', () => {
    renderEditor(<Player projectName={NAME} />, { editor: { mode: 'preview' } });
    expect(screen.queryByRole('button', { name: /in the player/ })).not.toBeInTheDocument();
    expect(screen.getByText('Lina Moreau · Episode 4')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Aspect ratio' })).not.toBeInTheDocument();
  });

  it('asks for footage when the project is empty', () => {
    const snapshot = createSeedSnapshot();
    snapshot.video.timeline.clips = [];
    renderEditor(<Player projectName={NAME} />, { snapshot });
    expect(screen.getByText('Add footage to start')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import media' })).toBeInTheDocument();
  });
});

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@/components/ui/agent';
import { describe, expect, it } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import { EditorShell } from './EditorShell';

// One bridge for the file: it has no way to be destroyed.
const agent = createAgent();

function open() {
  render(<EditorShell snapshot={createSeedSnapshot()} />);
  return userEvent.setup();
}

const sidebar = () => screen.queryByRole('complementary', { name: 'Sidebar' });
const chat = () => screen.queryByRole('complementary', { name: 'Chat' });
const hiddenBy = (element: HTMLElement | null) => element?.closest('[data-hidden]') ?? null;

describe('regions', () => {
  it('has a main region with the player, two named side regions and the timeline dock', () => {
    open();
    expect(screen.getByRole('main', { name: 'Editor' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Player' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Timeline dock' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Timeline' })).toBeInTheDocument();
    expect(sidebar()).toBeInTheDocument();
    expect(chat()).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Panel rail' })).toBeInTheDocument();
  });

  it('has one top-level heading: the project', () => {
    open();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      within(screen.getByRole('heading', { level: 1 })).getByRole('textbox', {
        name: 'Project name',
      }),
    ).toHaveValue('Sunday Sauce, episode 4');
  });

  it('has a named handle for each side panel and the timeline', () => {
    open();
    expect(screen.getByRole('separator', { name: 'Resize sidebar' })).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: 'Resize chat' })).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: 'Resize timeline' })).toBeInTheDocument();
  });
});

describe('left panel view', () => {
  it('opens with Inspect for the selected title, and shows the view the rail asks for', async () => {
    const user = open();
    expect(screen.getByRole('button', { name: 'Back to Media' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Music' }));
    expect(screen.getByRole('region', { name: 'Add music' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Designs' })).not.toBeInTheDocument();
  });

  it("opens a track's view from its + in the timeline", async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Add a voiceover' }));
    // The view shows at once, though the title is still selected.
    expect(screen.getByRole('region', { name: 'Add a voiceover' })).toBeInTheDocument();
  });
});

describe('timeline', () => {
  const lane = (track: string) => document.querySelector(`[data-lane="${track}"]`) as HTMLElement;
  const clipsOn = (track: string) => within(lane(track)).getAllByRole('button');

  it('opens with the lower third selected at seven seconds', () => {
    open();
    expect(screen.getByLabelText('Timecode')).toHaveTextContent('00:07.00 / 00:30.00');
    expect(within(lane('text')).getByRole('button', { name: /^Lina Moreau/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('splits the selected clip at the playhead with s, and undoes it with Control+Z', async () => {
    const user = open();
    expect(clipsOn('text')).toHaveLength(2);
    await user.keyboard('s');
    expect(clipsOn('text')).toHaveLength(3);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /^Undo: Split Lina Moreau/ })).toBeInTheDocument(),
    );
    await user.keyboard('{Control>}z{/Control}');
    await waitFor(() => expect(clipsOn('text')).toHaveLength(2));
  });

  it('deletes the selected clip from the dock bar', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Delete clip' }));
    expect(clipsOn('text')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Delete clip' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('adds a title at the playhead with t and selects it', async () => {
    const user = open();
    await user.keyboard('t');
    expect(within(lane('text')).getByRole('button', { name: /^New title/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('switches the format from the player', async () => {
    const user = open();
    await user.click(screen.getByRole('combobox', { name: 'Aspect ratio' }));
    await user.click(await screen.findByRole('option', { name: '9:16' }));
    expect(screen.getByText('1080 × 1920')).toBeInTheDocument();
  });
});

describe('keyboard shortcuts', () => {
  it('switches to Preview with p and back to Edit with e', async () => {
    const user = open();
    await user.keyboard('p');
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
    expect(hiddenBy(sidebar())).not.toBeNull();
    expect(hiddenBy(chat())).not.toBeNull();
    await user.keyboard('e');
    expect(screen.getByRole('radio', { name: 'Edit' })).toBeChecked();
    expect(hiddenBy(sidebar())).toBeNull();
  });

  it('does not switch mode while a message is being typed', async () => {
    const user = open();
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'pad');
    expect(screen.getByRole('radio', { name: 'Edit' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('pad');
  });

  it('chooses tools with v, b and h', async () => {
    const user = open();
    await user.keyboard('h');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('b');
    expect(screen.getByRole('button', { name: 'Cut' })).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('v');
    expect(screen.getByRole('button', { name: 'Select' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('hides the panels and the mode band with Control+. and brings them back', async () => {
    const user = open();
    await user.keyboard('{Control>}.{/Control}');
    expect(hiddenBy(sidebar())).not.toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Editor mode' })).not.toBeInTheDocument();
    await user.keyboard('{Control>}.{/Control}');
    expect(hiddenBy(sidebar())).toBeNull();
    expect(screen.getByRole('radiogroup', { name: 'Editor mode' })).toBeInTheDocument();
  });

  it('hides the chrome with Control+\\ too, even from the message field', async () => {
    const user = open();
    screen.getByRole('textbox', { name: 'Message' }).focus();
    await user.keyboard('{Control>}\\{/Control}');
    expect(hiddenBy(chat())).not.toBeNull();
  });
});

describe('keyboard shortcuts list', () => {
  it('opens from Help, lists the shortcuts, and closes', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Help' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Keyboard shortcuts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByText('Preview mode')).toBeInTheDocument();
    // Two chords do the same thing, so it is listed twice.
    expect(within(dialog).getAllByText('Hide the panels and show only the video')).toHaveLength(2);
    expect(within(dialog).getAllByRole('term').length).toBeGreaterThanOrEqual(12);

    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument(),
    );
  });

  it('pauses the letter shortcuts while it is open', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Help' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Keyboard shortcuts' }));
    await screen.findByRole('dialog', { name: 'Keyboard shortcuts' });
    await user.keyboard('p');
    expect(screen.getByRole('radio', { name: 'Edit', hidden: true })).toBeChecked();
  });
});

describe('for an agent', () => {
  it('names every control and lets an agent drive the editor', async () => {
    const user = open();
    void user;

    const components = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== 'more');
    for (const entry of components) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const labels = components.map((entry) => entry.label);
    for (const label of [
      'Editor mode',
      'Timeline',
      'Aspect ratio',
      'Message',
      'Send',
      'Media',
      'Music',
      'Project name',
      'Pan',
    ]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    let result = await act(() =>
      agent.act({
        steps: [
          { ref: 'Editor mode', action: 'setValue', args: ['preview'] },
          { ref: 'Editor mode', action: 'setValue', args: ['edit'] },
          { ref: 'Timeline', action: 'split', args: ['Kitchen wide.mp4', 3] },
          { ref: 'Message', action: 'setValue', args: ['Make the header sticky.'] },
        ],
      }),
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('radio', { name: 'Edit' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make the header sticky.');
    expect(
      within(document.querySelector('[data-lane="video"]') as HTMLElement).getAllByRole('button'),
    ).toHaveLength(5);

    result = await act(() => agent.act({ steps: [{ ref: 'Send', action: 'press' }] }));
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() =>
      expect(screen.getByRole('log', { name: 'Conversation' })).toHaveTextContent(
        'Make the header sticky.',
      ),
    );
  });
});

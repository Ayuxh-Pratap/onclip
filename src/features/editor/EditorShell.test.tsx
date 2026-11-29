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
  it('has a main region and two named side regions', () => {
    open();
    expect(screen.getByRole('main', { name: 'Editor' })).toBeInTheDocument();
    expect(sidebar()).toBeInTheDocument();
    expect(chat()).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Panel rail' })).toBeInTheDocument();
  });

  it('has one top-level heading: the project', () => {
    open();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Checkout redesign');
  });

  it('has a named handle for each side panel', () => {
    open();
    expect(screen.getByRole('separator', { name: 'Resize sidebar' })).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: 'Resize chat' })).toBeInTheDocument();
  });
});

describe('left panel view', () => {
  it('shows Artifacts in place of Pages and Designs when the rail asks', async () => {
    const user = open();
    expect(screen.getByRole('region', { name: 'Designs' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Artifacts' }));
    expect(screen.queryByRole('region', { name: 'Designs' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Artifacts' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Files' }));
    expect(screen.getByRole('region', { name: 'Designs' })).toBeInTheDocument();
  });
});

describe('selection', () => {
  it('is shared by the Designs list and the canvas', async () => {
    const user = open();
    const designs = screen.getByRole('region', { name: 'Designs' });
    const canvas = screen.getByRole('group', { name: 'Canvas' });
    await user.click(within(designs).getByRole('button', { name: 'Pricing' }));
    expect(within(canvas).getByRole('button', { name: 'Pricing' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(canvas).getByRole('button', { name: 'Home' }));
    expect(within(designs).getByRole('button', { name: 'Home' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(designs).getByRole('button', { name: 'Pricing' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

describe('keyboard shortcuts', () => {
  it('switches to Preview with p and back to Design with d', async () => {
    const user = open();
    await user.keyboard('p');
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
    expect(hiddenBy(sidebar())).not.toBeNull();
    expect(hiddenBy(chat())).not.toBeNull();
    await user.keyboard('d');
    expect(screen.getByRole('radio', { name: 'Design' })).toBeChecked();
    expect(hiddenBy(sidebar())).toBeNull();
  });

  it('does not switch mode while a message is being typed', async () => {
    const user = open();
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'pad');
    expect(screen.getByRole('radio', { name: 'Design' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('pad');
  });

  it('chooses tools with v and h', async () => {
    const user = open();
    await user.keyboard('h');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveAttribute('aria-pressed', 'true');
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
  it('opens from Tips, lists the shortcuts, and returns focus when closed', async () => {
    const user = open();
    const tips = screen.getByRole('button', { name: 'Tips' });
    await user.click(tips);
    const dialog = await screen.findByRole('dialog', { name: 'Keyboard shortcuts' });
    expect(within(dialog).getByText('Preview mode')).toBeInTheDocument();
    // Two chords do the same thing, so it is listed twice.
    expect(within(dialog).getAllByText('Hide the panels and show only the canvas')).toHaveLength(2);
    expect(within(dialog).getAllByRole('term').length).toBeGreaterThanOrEqual(12);

    await user.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument(),
    );
    expect(tips).toHaveFocus();
  });

  it('pauses the letter shortcuts while it is open', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Tips' }));
    await screen.findByRole('dialog', { name: 'Keyboard shortcuts' });
    await user.keyboard('p');
    expect(screen.getByRole('radio', { name: 'Design', hidden: true })).toBeChecked();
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
    for (const label of ['Editor mode', 'Canvas', 'Message', 'Send', 'Files', 'Artifacts', 'Pan']) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    let result = await act(() =>
      agent.act({
        steps: [
          { ref: 'Editor mode', action: 'setValue', args: ['preview'] },
          { ref: 'Editor mode', action: 'setValue', args: ['design'] },
          { ref: 'Message', action: 'setValue', args: ['Make the header sticky.'] },
        ],
      }),
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('radio', { name: 'Design' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make the header sticky.');

    result = await act(() => agent.act({ steps: [{ ref: 'Send', action: 'press' }] }));
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() =>
      expect(screen.getByRole('log', { name: 'Conversation' })).toHaveTextContent(
        'Make the header sticky.',
      ),
    );
  });
});

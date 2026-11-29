import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryDataSource } from '@/data/memory/memory-data-source';
import { renderEditor } from '@/test/render-editor';
import { ChatPanel } from './ChatPanel';

const field = () => screen.getByRole('textbox', { name: 'Message' });
const send = () => screen.getByRole('button', { name: 'Send' });
const messages = () =>
  within(screen.getByRole('log', { name: 'Conversation' })).getAllByRole('article');

describe('transcript', () => {
  it('is a log of the conversation, prompts and replies in turn', () => {
    renderEditor(<ChatPanel />);
    expect(messages()).toHaveLength(16);
    expect(messages()[0]).toHaveAccessibleName('Message from you');
    expect(messages()[1]).toHaveAccessibleName('Message from the assistant');
    expect(messages()[0]).toHaveTextContent(
      'Make the hero section two columns and move the CTA above the fold.',
    );
  });

  it('renders a reply as paragraphs and lists, with how long it took', () => {
    renderEditor(<ChatPanel />);
    const reply = messages()[1];
    expect(within(reply!).getAllByRole('listitem')).toHaveLength(3);
    expect(reply).toHaveTextContent('8.0s');
  });

  it('copies a message to the clipboard', async () => {
    const { user } = renderEditor(<ChatPanel />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await user.click(within(messages()[2]!).getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(
      'The heading feels heavy. Try one step down and a little more air under it.',
    );
  });

  it('offers a way back to the end', () => {
    renderEditor(<ChatPanel />);
    expect(
      screen.getByRole('button', { name: 'Scroll to bottom', hidden: true }),
    ).toBeInTheDocument();
  });
});

describe('composer', () => {
  it('cannot send an empty message', () => {
    renderEditor(<ChatPanel />);
    expect(field()).toHaveValue('');
    expect(send()).toHaveAttribute('aria-disabled', 'true');
  });

  it('cannot send only spaces', async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.type(field(), '   ');
    expect(send()).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Enter}');
    expect(messages()).toHaveLength(16);
  });

  it('sends what was typed when Send is pressed, and clears the field', async () => {
    const { user, source } = renderEditor(<ChatPanel />);
    await user.type(field(), 'Make it darker.');
    expect(send()).not.toHaveAttribute('aria-disabled');
    await user.click(send());

    await waitFor(() => expect(messages()).toHaveLength(17));
    expect(messages().at(-1)).toHaveAccessibleName('Message from you');
    expect(messages().at(-1)).toHaveTextContent('Make it darker.');
    expect(field()).toHaveValue('');
    expect((await source.getSnapshot()).transcript).toHaveLength(17);
  });

  it('sends on Enter', async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.type(field(), 'Tighten the header{Enter}');
    await waitFor(() => expect(messages()).toHaveLength(17));
    expect(messages().at(-1)).toHaveTextContent('Tighten the header');
  });

  it('starts a new line on Shift+Enter instead of sending', async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.type(field(), 'one{Shift>}{Enter}{/Shift}two');
    expect(field()).toHaveValue('one\ntwo');
    expect(messages()).toHaveLength(16);
  });

  it('sends through the data layer, not around it', async () => {
    const source = createMemoryDataSource();
    const sendMessage = vi.spyOn(source, 'sendMessage');
    const { user } = renderEditor(<ChatPanel />, { source });
    await user.type(field(), 'Hello{Enter}');
    await waitFor(() => expect(sendMessage).toHaveBeenCalledExactlyOnceWith({ text: 'Hello' }));
  });

  it('marks the controls that are not built yet as unavailable', () => {
    renderEditor(<ChatPanel />);
    for (const name of ['Select an element', 'Agent sound', 'Auto']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true');
    }
  });
});

describe('new chat', () => {
  it('empties the conversation, here and in the data layer', async () => {
    const { user, source } = renderEditor(<ChatPanel />);
    await user.click(screen.getByRole('button', { name: 'New chat' }));
    await waitFor(() =>
      expect(screen.getByRole('log', { name: 'Conversation' })).toHaveTextContent(
        'Ask for a change to get started.',
      ),
    );
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect((await source.getSnapshot()).transcript).toEqual([]);
  });
});

describe('model menu', () => {
  const trigger = () => screen.getByRole('button', { name: /^Model:/ });

  it('shows the chosen model and effort on its button', () => {
    renderEditor(<ChatPanel />);
    expect(trigger()).toHaveAccessibleName('Model: Sonnet Medium');
    expect(trigger()).toHaveTextContent('Sonnet Medium');
  });

  it('lists the models', async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.click(trigger());
    const menu = await screen.findByRole('menu', { name: 'Model: Sonnet Medium' });
    expect(within(menu).getByText('Model')).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Opus' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Haiku' })).not.toHaveAttribute(
      'aria-haspopup',
    );
  });

  it('chooses a model without effort levels', async () => {
    const { user, source } = renderEditor(<ChatPanel />);
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'Haiku' }));
    await waitFor(() => expect(trigger()).toHaveAccessibleName('Model: Haiku'));
    expect((await source.getSnapshot()).selection).toEqual({ modelId: 'haiku', effort: null });
  });

  it("chooses an effort from a model's submenu", async () => {
    const { user, source } = renderEditor(<ChatPanel />);
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'Opus' }));
    const efforts = await screen.findAllByRole('menuitemradio');
    expect(efforts.map((item) => item.textContent)).toEqual(['Default', 'Low', 'Medium', 'High']);
    await user.click(screen.getByRole('menuitemradio', { name: 'High' }));
    await waitFor(() => expect(trigger()).toHaveAccessibleName('Model: Opus High'));
    expect((await source.getSnapshot()).selection).toEqual({ modelId: 'opus', effort: 'high' });
  });

  it("checks the current effort in the current model's submenu", async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.click(trigger());
    await user.click(await screen.findByRole('menuitem', { name: 'Sonnet' }));
    expect(await screen.findByRole('menuitemradio', { name: 'Medium' })).toBeChecked();
    expect(screen.getByRole('menuitemradio', { name: 'Low' })).not.toBeChecked();
  });
});

describe('usage meter', () => {
  it('opens a dialog that says how full the context window is', async () => {
    const { user } = renderEditor(<ChatPanel />);
    await user.click(screen.getByRole('button', { name: 'Context and plan usage' }));
    const dialog = await screen.findByRole('dialog', { name: 'Context and plan usage' });
    expect(dialog).toHaveTextContent('Context window');
    expect(dialog).toHaveTextContent('40% used · 81k of 200k tokens');
    expect(within(dialog).getByRole('meter', { name: 'Context window' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
  });

  it('closes with Escape and returns focus to its button', async () => {
    const { user } = renderEditor(<ChatPanel />);
    const trigger = screen.getByRole('button', { name: 'Context and plan usage' });
    await user.click(trigger);
    await screen.findByRole('dialog', { name: 'Context and plan usage' });
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Context and plan usage' }),
      ).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });
});

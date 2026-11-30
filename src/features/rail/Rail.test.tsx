import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { uiSdkWarningsAfter } from '@/test/late-warnings';
import { renderEditor } from '@/test/render-editor';
import { ShortcutsDialog } from '@/features/editor/ShortcutsDialog';
import { Rail } from './Rail';

describe('Rail', () => {
  it('is a navigation landmark with named controls', () => {
    renderEditor(<Rail />);
    const rail = screen.getByRole('navigation', { name: 'Panel rail' });
    expect(within(rail).getByRole('button', { name: 'onclip' })).toBeInTheDocument();
    expect(within(rail).getByRole('button', { name: 'Help' })).toBeInTheDocument();
    const views = within(rail).getByRole('group', { name: 'Left panel view' });
    expect(
      within(views)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Media', 'Overlays', 'Video', 'Voiceover', 'Music', 'Captions']);
  });

  it('shows the onclip mark, in the brand colour, on the logo button', () => {
    renderEditor(<Rail />);
    const logo = screen.getByRole('button', { name: 'onclip' });
    const mark = logo.querySelector('svg[data-brand="onclip-mark"]');
    expect(mark).not.toBeNull();
    expect(mark).toHaveClass('text-primary');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    // The slice through the play triangle is a mask; its id must be unique per mark.
    const maskId = mark?.querySelector('mask')?.id;
    expect(maskId).toBeTruthy();
    expect(mark?.querySelector('path[mask]')).toHaveAttribute('mask', `url(#${maskId})`);
  });

  it('gives each onclip mark its own mask id', () => {
    renderEditor(
      <>
        <Rail />
        <Rail />
      </>,
    );
    const ids = Array.from(document.querySelectorAll('svg[data-brand="onclip-mark"] mask')).map(
      (mask) => mask.id,
    );
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });

  it('shows Media as the pressed view at first', () => {
    renderEditor(<Rail />);
    expect(screen.getByRole('button', { name: 'Media' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Music' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches the left panel view and moves the pressed state', async () => {
    const { user, editor } = renderEditor(<Rail />);
    await user.click(screen.getByRole('button', { name: 'Music' }));
    expect(editor.getState().leftView).toBe('music');
    expect(screen.getByRole('button', { name: 'Music' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Media' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the current view when it is pressed again, and leaves Inspect for it', async () => {
    const { user, editor } = renderEditor(<Rail />);
    expect(editor.getState().inspecting).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Media' }));
    expect(editor.getState()).toMatchObject({ leftView: 'media', inspecting: false });
    expect(screen.getByRole('button', { name: 'Media' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('refuses to unpress the current view the way UI SDK expects, without a warning', async () => {
    const { user } = renderEditor(<Rail />);
    const warnings = await uiSdkWarningsAfter(() =>
      user.click(screen.getByRole('button', { name: 'Media' })),
    );
    expect(warnings).toEqual([]);
  });

  it('switches view from the keyboard', async () => {
    const { user, editor } = renderEditor(<Rail />);
    screen.getByRole('button', { name: 'Captions' }).focus();
    await user.keyboard('{Enter}');
    expect(editor.getState().leftView).toBe('caption');
  });

  it('opens the main menu with its items and submenus', async () => {
    const { user } = renderEditor(<Rail />);
    await user.click(screen.getByRole('button', { name: 'onclip' }));
    // UI SDK names a menu after the button that opens it.
    const menu = await screen.findByRole('menu', { name: 'onclip' });
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent?.replace(/[⁦-⁩]/g, '')),
    ).toEqual([
      expect.stringMatching(/^Settings/),
      'Check for Updates…',
      'File',
      'Edit',
      'View',
      'Reset onclip…',
      expect.stringMatching(/^Quit onclip/),
    ]);
    expect(within(menu).getByRole('menuitem', { name: /Settings/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(within(menu).getByRole('menuitem', { name: 'View' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
  });

  it('closes the main menu with Escape and returns focus to its button', async () => {
    const { user } = renderEditor(<Rail />);
    const trigger = screen.getByRole('button', { name: 'onclip' });
    await user.click(trigger);
    await screen.findByRole('menu', { name: 'onclip' });
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu', { name: 'onclip' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('zooms the timeline from View', async () => {
    const { user, timeline } = renderEditor(<Rail />);
    await user.click(screen.getByRole('button', { name: 'onclip' }));
    await user.click(await screen.findByRole('menuitem', { name: 'View' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Zoom In' }));
    expect(timeline.getState().zoom).toBe(38);
  });

  it('opens the keyboard shortcuts from Help', async () => {
    const { user, editor } = renderEditor(
      <>
        <Rail />
        <ShortcutsDialog />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Help' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Keyboard shortcuts' }));
    expect(editor.getState().shortcutsOpen).toBe(true);
    expect(await screen.findByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });
});

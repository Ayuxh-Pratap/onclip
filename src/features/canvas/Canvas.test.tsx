import { act, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import { renderEditor } from '@/test/render-editor';
import { Canvas } from './Canvas';
import { ModeBand } from './ModeSwitch';
import { ToolbarDock } from './Toolbar';

const frames = createSeedSnapshot().frames;

describe('Canvas', () => {
  it('is a named, focusable group that explains how to move it', () => {
    renderEditor(<Canvas frames={frames} />);
    const canvas = screen.getByRole('group', { name: 'Canvas' });
    expect(canvas).toHaveAttribute('tabindex', '0');
    expect(canvas).toHaveAccessibleDescription(/Scroll to pan/);
  });

  it('draws every frame of the current page, named', () => {
    renderEditor(<Canvas frames={frames} />);
    const canvas = screen.getByRole('group', { name: 'Canvas' });
    expect(within(canvas).getAllByRole('button')).toHaveLength(9);
    expect(within(canvas).getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('leaves out frames of other pages', () => {
    const other = frames.map((frame, index) =>
      index === 0 ? { ...frame, pageId: 'elsewhere' } : frame,
    );
    renderEditor(<Canvas frames={other} />);
    expect(screen.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(8);
  });

  it('positions a frame at its place and size in canvas units', () => {
    renderEditor(<Canvas frames={frames} />);
    const frame = screen.getByRole('button', { name: 'Pricing' }).parentElement;
    expect(frame).toHaveStyle({ left: '1680px', top: '0px', width: '1512px', height: '982px' });
  });

  it('selects the frame that is pressed', async () => {
    const { user, editor } = renderEditor(<Canvas frames={frames} />);
    await user.click(screen.getByRole('button', { name: 'Checkout' }));
    expect(editor.getState().selectedFrameId).toBe('frame-4');
    expect(screen.getByRole('button', { name: 'Checkout' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('clears the selection when empty canvas is pressed', async () => {
    const { user, editor } = renderEditor(<Canvas frames={frames} />, {
      editor: { selectedFrameId: 'frame-4' },
    });
    await user.click(screen.getByRole('group', { name: 'Canvas' }));
    expect(editor.getState().selectedFrameId).toBeNull();
  });

  it('does not select frames while the hand tool is chosen', () => {
    renderEditor(<Canvas frames={frames} />, { editor: { tool: 'pan' } });
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled();
  });

  it('shows frame titles only from a zoom of 0.18', () => {
    const { editor, container } = renderEditor(<Canvas frames={frames} />, {
      editor: { zoom: 0.11 },
    });
    expect(container).not.toHaveTextContent('Home');
    act(() => editor.getState().setZoom(0.18));
    expect(container).toHaveTextContent('Home');
    act(() => editor.getState().setZoom(0.17));
    expect(container).not.toHaveTextContent('Home');
  });
});

describe('ModeBand', () => {
  it('is a radio group with Design chosen', () => {
    renderEditor(<ModeBand />);
    const group = screen.getByRole('radiogroup', { name: 'Editor mode' });
    expect(within(group).getByRole('radio', { name: 'Design' })).toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Preview' })).not.toBeChecked();
  });

  it('switches mode when an option is pressed', async () => {
    const { user, editor } = renderEditor(<ModeBand />);
    await user.click(screen.getByRole('radio', { name: 'Preview' }));
    expect(editor.getState().mode).toBe('preview');
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
  });

  it('follows the store when the mode changes elsewhere', () => {
    const { editor } = renderEditor(<ModeBand />);
    act(() => editor.getState().setMode('preview'));
    expect(screen.getByRole('radio', { name: 'Preview' })).toBeChecked();
  });

  it('moves between options with the arrow keys, as radios do', async () => {
    const { user, editor } = renderEditor(<ModeBand />);
    screen.getByRole('radio', { name: 'Design' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(editor.getState().mode).toBe('preview');
    expect(screen.getByRole('radio', { name: 'Preview' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(editor.getState().mode).toBe('design');
  });

  it('has one tab stop', () => {
    renderEditor(<ModeBand />);
    const stops = screen.getAllByRole('radio').filter((radio) => radio.tabIndex === 0);
    expect(stops).toHaveLength(1);
  });

  it('is put away when the chrome is hidden in Design, and stays in Preview', () => {
    const { editor } = renderEditor(<ModeBand />);
    act(() => editor.getState().toggleChrome());
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    act(() => editor.getState().setMode('preview'));
    expect(screen.getByRole('radiogroup', { name: 'Editor mode' })).toBeInTheDocument();
  });

  it('marks the switch for the panels to measure', () => {
    renderEditor(<ModeBand />);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('data-mode-switch');
  });
});

describe('ToolbarDock', () => {
  it('is a toolbar of named controls', () => {
    renderEditor(<ToolbarDock />);
    const toolbar = screen.getByRole('toolbar', { name: 'Canvas tools' });
    expect(
      within(toolbar)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label') ?? button.textContent),
    ).toEqual(['Select', 'Pan', 'New Browser', 'Text', 'Artifact', 'Image', 'Start']);
  });

  it('starts with Select pressed', () => {
    renderEditor(<ToolbarDock />);
    expect(screen.getByRole('button', { name: 'Select' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('chooses the hand tool, one tool at a time', async () => {
    const { user, editor } = renderEditor(<ToolbarDock />);
    await user.click(screen.getByRole('button', { name: 'Pan' }));
    expect(editor.getState().tool).toBe('pan');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Select' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the current tool when it is pressed again', async () => {
    const { user, editor } = renderEditor(<ToolbarDock />);
    await user.click(screen.getByRole('button', { name: 'Select' }));
    expect(editor.getState().tool).toBe('select');
  });

  it('has one tab stop and moves between controls with the arrow keys', async () => {
    const { user } = renderEditor(<ToolbarDock />);
    const toolbar = screen.getByRole('toolbar', { name: 'Canvas tools' });
    const stops = within(toolbar)
      .getAllByRole('button')
      .filter((button) => button.tabIndex === 0);
    expect(stops).toHaveLength(1);

    screen.getByRole('button', { name: 'Select' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'New Browser' })).toHaveFocus();
  });

  it('marks the tools that are not built yet as unavailable, and they do nothing', async () => {
    const { user, editor } = renderEditor(<ToolbarDock />);
    for (const name of ['New Browser', 'Text', 'Artifact', 'Image', 'Start']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-disabled', 'true');
    }
    await user.click(screen.getByRole('button', { name: 'Text' }));
    expect(editor.getState().tool).toBe('select');
  });

  it('folds the drawing tools away in Preview so they cannot be reached', () => {
    const { editor } = renderEditor(<ToolbarDock />);
    const group = screen.getByRole('button', { name: 'Text' }).closest('[data-divided]');
    expect(group).not.toHaveAttribute('inert');
    act(() => editor.getState().setMode('preview'));
    expect(group).toHaveAttribute('inert');
    expect(group).toHaveAttribute('data-folded');
    expect(screen.getByRole('button', { name: 'Select' }).closest('[inert]')).toBeNull();
  });

  it('centres between the panels, and across the window when they are hidden', () => {
    const { editor } = renderEditor(<ToolbarDock />);
    const dock = screen.getByRole('toolbar').parentElement;
    expect(dock).toHaveStyle({ insetInlineStart: '319px', insetInlineEnd: '307px' });
    act(() => editor.getState().setMode('preview'));
    expect(dock).toHaveStyle({ insetInlineStart: '0px', insetInlineEnd: '0px' });
  });

  it('describes a control with a card while the pointer is on it', async () => {
    const { user } = renderEditor(<ToolbarDock />);
    await user.hover(screen.getByRole('button', { name: 'Pan' }));
    const card = screen.getByRole('tooltip');
    expect(card).toHaveTextContent('Pan the canvas');
    expect(screen.getByRole('button', { name: 'Pan' })).toHaveAccessibleDescription(
      /Pan the canvas/,
    );
  });

  it('closes the card of a control that is pressed', async () => {
    const { user } = renderEditor(<ToolbarDock />);
    await user.hover(screen.getByRole('button', { name: 'Pan' }));
    await user.click(screen.getByRole('button', { name: 'Pan' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

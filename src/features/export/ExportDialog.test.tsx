import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderEditor } from '@/test/render-editor';
import { ExportDialog } from './ExportDialog';

const openDialog = (name = 'Sunday Sauce, episode 4') => {
  const rendered = renderEditor(<ExportDialog projectName={name} />);
  act(() => rendered.editor.getState().setExportOpen(true));
  return rendered;
};

describe('the export dialog', () => {
  it('is closed until asked for', () => {
    renderEditor(<ExportDialog projectName="x" />);
    expect(screen.queryByRole('dialog', { name: 'Export' })).not.toBeInTheDocument();
  });

  it('names the project and offers format and resolution', async () => {
    openDialog();
    expect(await screen.findByRole('dialog', { name: 'Export' })).toBeInTheDocument();
    expect(screen.getByText('Sunday Sauce, episode 4')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'MP4' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '1080p' })).toBeChecked();
    expect(screen.getByLabelText('Summary')).toHaveTextContent(
      '16:9 · 30 fps · 00:30.00 · about 42 MB',
    );
  });

  it('updates what it will make as the options change', async () => {
    const { user } = openDialog();
    await user.click(await screen.findByRole('radio', { name: '4K' }));
    await user.click(screen.getByRole('radio', { name: 'WebM' }));
    expect(screen.getByLabelText('Summary')).toHaveTextContent('about 168 MB');
    expect(screen.getByRole('button', { name: 'Export WebM' })).toBeInTheDocument();
  });

  it('cannot export yet, asks a person before an agent does, and closes with Cancel', async () => {
    const { user, editor } = openDialog();
    const button = await screen.findByRole('button', { name: 'Export MP4' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('data-agent-confirm', 'Render and export the whole timeline');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(editor.getState().exportOpen).toBe(false);
  });
});

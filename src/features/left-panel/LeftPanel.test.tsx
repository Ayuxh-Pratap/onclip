import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSeedSnapshot } from '@/data/memory/seed';
import { renderEditor } from '@/test/render-editor';
import { matchesQuery } from './ArtifactsView';
import { LeftPanel } from './LeftPanel';

function renderPanel(options: Parameters<typeof renderEditor>[1] = {}) {
  const snapshot = options.snapshot ?? createSeedSnapshot();
  return renderEditor(
    <LeftPanel
      project={snapshot.project}
      pages={snapshot.pages}
      frames={snapshot.frames}
      artifacts={snapshot.artifacts}
    />,
    { ...options, snapshot },
  );
}

describe('LeftPanel, Files view', () => {
  it('names the project and its branch', () => {
    renderPanel();
    expect(screen.getByRole('heading', { level: 1, name: 'Checkout redesign' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Branch ldavinci/skylark' })).toBeVisible();
  });

  it('lists the pages with the current one marked', () => {
    renderPanel();
    const pages = screen.getByRole('region', { name: 'Pages' });
    const rows = within(pages).getAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(within(pages).getByRole('button', { name: 'Canvas' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('lists the designs newest first', () => {
    renderPanel();
    const designs = screen.getByRole('region', { name: 'Designs' });
    const names = within(designs)
      .getAllByRole('listitem')
      .map((row) => row.textContent);
    expect(names).toHaveLength(9);
    expect(names[0]).toBe('A very long design name that runs past the panel edge');
    expect(names.at(-1)).toBe('Home');
  });

  it('selects a design, and clears the selection when it is pressed again', async () => {
    const { user, editor } = renderPanel();
    const row = screen.getByRole('button', { name: 'Checkout' });
    expect(row).toHaveAttribute('aria-pressed', 'false');

    await user.click(row);
    expect(editor.getState().selectedFrameId).toBe('frame-4');
    expect(row).toHaveAttribute('aria-pressed', 'true');

    await user.click(row);
    expect(editor.getState().selectedFrameId).toBeNull();
    expect(row).toHaveAttribute('aria-pressed', 'false');
  });

  it('selects one design at a time', async () => {
    const { user } = renderPanel();
    await user.click(screen.getByRole('button', { name: 'Checkout' }));
    await user.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('button', { name: 'Checkout' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('has a named handle between Pages and Designs', () => {
    renderPanel();
    expect(screen.getByRole('separator', { name: 'Resize pages and designs' })).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
  });

  it('marks the page button it cannot act on as unavailable, not missing', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'New page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('LeftPanel, Artifacts view', () => {
  const withArtifacts = () => {
    const snapshot = createSeedSnapshot();
    snapshot.artifacts = [
      { id: 'a1', name: 'Pricing table' },
      { id: 'a2', name: 'Hero copy' },
    ];
    return snapshot;
  };

  it('replaces Pages and Designs with the artifact list', () => {
    renderPanel({ editor: { leftView: 'artifacts' } });
    expect(screen.queryByRole('region', { name: 'Pages' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Artifacts' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Checkout redesign' })).toBeVisible();
  });

  it('says how to make one when there are none', () => {
    renderPanel({ editor: { leftView: 'artifacts' } });
    expect(screen.getByRole('status')).toHaveTextContent(
      'No artifacts. Draw one on the canvas or ask in chat.',
    );
  });

  it('lists the artifacts', () => {
    renderPanel({ editor: { leftView: 'artifacts' }, snapshot: withArtifacts() });
    const list = screen.getByRole('list', { name: 'Artifacts' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Pricing table', 'Hero copy']);
  });

  it('filters the list as the search is typed', async () => {
    const { user } = renderPanel({
      editor: { leftView: 'artifacts' },
      snapshot: withArtifacts(),
    });
    await user.type(screen.getByRole('searchbox', { name: 'Search artifacts' }), 'hero');
    expect(screen.getAllByRole('listitem').map((row) => row.textContent)).toEqual(['Hero copy']);
  });

  it('says so when nothing matches', async () => {
    const { user } = renderPanel({
      editor: { leftView: 'artifacts' },
      snapshot: withArtifacts(),
    });
    await user.type(screen.getByRole('searchbox', { name: 'Search artifacts' }), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('No artifacts match "zzz".');
  });
});

describe('matchesQuery', () => {
  it('ignores case and surrounding space, and matches everything when empty', () => {
    expect(matchesQuery('Hero copy', '  HERO ')).toBe(true);
    expect(matchesQuery('Hero copy', 'table')).toBe(false);
    expect(matchesQuery('Hero copy', '')).toBe(true);
  });
});

'use client';

import { useState } from 'react';
import { IconButton } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import type { Artifact } from '@/data';
import { cn } from '@/lib/cn';
import { LIST, ROW, ROW_NAME, SECTION, SECTION_HEADER_WITH_ACTION, SECTION_TITLE } from './styles';

/** Whether an artifact's name contains the query, ignoring case and surrounding space. */
export function matchesQuery(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

/** The left panel's Artifacts view: a searchable list of the project's artifacts. */
export function ArtifactsView({ artifacts }: { artifacts: Artifact[] }) {
  const [query, setQuery] = useState('');
  const shown = artifacts.filter((artifact) => matchesQuery(artifact.name, query));

  return (
    <section aria-labelledby="artifacts-title" className={cn(SECTION, 'p-0')}>
      <div className={SECTION_HEADER_WITH_ACTION}>
        <h2 id="artifacts-title" className={SECTION_TITLE}>
          Artifacts
        </h2>
        <IconButton label="New artifact" icon="add" size="md" unavailable />
      </div>
      <div className="mx-2-5 mt-0 mb-2 flex flex-none items-center gap-1-5 rounded-sm bg-fill-hover px-2 py-1 text-text-tertiary">
        <Icon name="search" size="sm" />
        <Input
          type="search"
          aria-label="Search artifacts"
          placeholder="Search artifacts"
          maxLength={200}
          value={query}
          onValueChange={setQuery}
          className="min-w-0 flex-1 text-row"
        />
      </div>
      {shown.length === 0 ? (
        <p role="status" className="m-0 px-4-5 py-2 text-supporting text-text-secondary">
          {artifacts.length === 0
            ? 'No artifacts. Draw one on the canvas or ask in chat.'
            : `No artifacts match "${query.trim()}".`}
        </p>
      ) : (
        <ul className={LIST} aria-label="Artifacts">
          {shown.map((artifact) => (
            <li key={artifact.id}>
              <span className={ROW}>
                <Icon name="artifacts" size="sm" />
                <span className={ROW_NAME}>{artifact.name}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

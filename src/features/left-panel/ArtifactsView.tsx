'use client';

import { Input } from '@ui-sdk/react/input';
import { useState } from 'react';
import type { Artifact } from '@/data';
import { Icon } from '@/design-system/icons';
import { IconButton } from '@/design-system/ui/IconButton';
import styles from './LeftPanel.module.css';

/** Whether an artifact's name contains the query, ignoring case and surrounding space. */
export function matchesQuery(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

/** The left panel's Artifacts view: a searchable list of the project's artifacts. */
export function ArtifactsView({ artifacts }: { artifacts: Artifact[] }) {
  const [query, setQuery] = useState('');
  const shown = artifacts.filter((artifact) => matchesQuery(artifact.name, query));

  return (
    <section aria-labelledby="artifacts-title" className={styles.section}>
      <div className={styles.sectionHeader} data-action="">
        <h2 id="artifacts-title" className={styles.sectionTitle}>
          Artifacts
        </h2>
        <IconButton label="New artifact" icon="add" size="md" unavailable />
      </div>
      <div className={styles.search}>
        <Icon name="search" size="sm" />
        <Input
          type="search"
          aria-label="Search artifacts"
          placeholder="Search artifacts"
          maxLength={200}
          value={query}
          onValueChange={setQuery}
          className={styles.searchInput}
        />
      </div>
      {shown.length === 0 ? (
        <p role="status" className={styles.empty}>
          {artifacts.length === 0
            ? 'No artifacts. Draw one on the canvas or ask in chat.'
            : `No artifacts match "${query.trim()}".`}
        </p>
      ) : (
        <ul className={styles.list} aria-label="Artifacts">
          {shown.map((artifact) => (
            <li key={artifact.id}>
              <span className={styles.row}>
                <Icon name="artifacts" size="sm" />
                <span className={styles.rowName}>{artifact.name}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

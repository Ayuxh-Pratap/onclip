'use client';

import { createContext, use, useState, type ReactNode } from 'react';
import { createDataSource, type EditorDataSource, type EditorSnapshot } from './index';

const DataSourceContext = createContext<EditorDataSource | null>(null);

interface DataSourceProviderProps {
  /** The snapshot the server rendered, so the client source starts from the same data. */
  initial: EditorSnapshot;
  /** A source to use instead of the default one, for tests. */
  source?: EditorDataSource;
  children: ReactNode;
}

export function DataSourceProvider({ initial, source, children }: DataSourceProviderProps) {
  const [created] = useState(() => source ?? createDataSource(initial));
  return <DataSourceContext value={source ?? created}>{children}</DataSourceContext>;
}

export function useDataSource(): EditorDataSource {
  const source = use(DataSourceContext);
  if (source === null) throw new Error('useDataSource needs a DataSourceProvider above it.');
  return source;
}

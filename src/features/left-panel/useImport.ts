'use client';

import type { MediaAsset } from '@/data';
import { useDataSource } from '@/data/DataSourceProvider';
import { useTimelineStoreApi } from '@/features/timeline/TimelineProvider';
import { IMPORT_SAMPLE, importDone, importProgress } from './panel';

/**
 * Starts a simulated import: the sample files' progress climbs each frame, and once all are in
 * the data source stores them and they join the media. It runs on in the store when the view
 * changes, so editing goes on meanwhile. `onDone` gets the files once they are in, for a caller
 * that also places them (an upload from the Overlays view lays them over the video).
 */
export function useImport(): (onDone?: (assets: MediaAsset[]) => void) => void {
  const store = useTimelineStoreApi();
  const source = useDataSource();
  return (onDone) => {
    if (store.getState().importing.length > 0) return;
    const began = performance.now();
    const tick = (): void => {
      const elapsed = performance.now() - began;
      const progress = IMPORT_SAMPLE.map((_, index) => importProgress(elapsed, index));
      store
        .getState()
        .setImporting(
          IMPORT_SAMPLE.map((file, index) => ({ name: file.name, progress: progress[index] ?? 0 })),
        );
      if (!importDone(progress)) {
        requestAnimationFrame(tick);
        return;
      }
      source
        .importMedia([...IMPORT_SAMPLE])
        .then((assets) => {
          store.getState().addAssets(assets);
          onDone?.(assets);
        })
        .catch(() => {})
        .finally(() => store.getState().setImporting([]));
    };
    tick();
  };
}

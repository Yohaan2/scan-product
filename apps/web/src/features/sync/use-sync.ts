import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { readSyncSummary, type SyncSummary } from '../../db/sync-repository.ts';
import { syncEngine } from './start-sync.ts';
import type { SyncState } from './sync-engine.ts';

export function useSyncState(): SyncState {
  return useSyncExternalStore(syncEngine.subscribe, syncEngine.getState);
}

/** Undefined while loading. */
export function useSyncSummary(): SyncSummary | undefined {
  return useLiveQuery(readSyncSummary);
}

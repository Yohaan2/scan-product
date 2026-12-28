import { watchPendingChanges } from '../../db/sync-repository.ts';
import { refreshExchangeRate } from '../exchange-rate/exchange-rate.ts';
import { createSyncEngine } from './sync-engine.ts';
import { synchronize } from './synchronize.ts';

/** With the app open in two tabs, only one synchronizes; both see the result in the database. */
async function synchronizeInOneTab(): Promise<void> {
  await navigator.locks.request('product-scan-sync', { ifAvailable: true }, async (lock) => {
    if (lock !== null) await Promise.all([synchronize(), refreshExchangeRate()]);
  });
}

export const syncEngine = createSyncEngine(synchronizeInOneTab);

/** Connects the engine to everything that should make it run. */
export function startSync(): void {
  const followVisibility = (): void => {
    if (document.visibilityState === 'visible') void syncEngine.resume();
    else syncEngine.pause();
  };
  document.addEventListener('visibilitychange', followVisibility);
  window.addEventListener('online', () => void syncEngine.syncNow());
  watchPendingChanges(() => {
    syncEngine.syncSoon();
  });
  followVisibility();
}

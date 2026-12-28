import { RequestError, type RequestFailure } from '../../shared/api-client.ts';

export const SYNC_INTERVAL_MS = 60_000;
export const DELAY_AFTER_SAVING_MS = 3_000;
const FIRST_RETRY_MS = 5_000;
export const LAST_RETRY_MS = 300_000;

export interface SyncState {
  isSyncing: boolean;
  /** Why the last attempt failed. Null when it worked or there has not been one. */
  failure: RequestFailure | null;
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;

/** Decides when to synchronize. It does not know what synchronizing consists of. */
export function createSyncEngine(synchronize: () => Promise<void>) {
  let state: SyncState = { isSyncing: false, failure: null };
  const listeners = new Set<() => void>();

  let running: Promise<void> | null = null;
  /** How many times somebody asked for a run. */
  let requests = 0;
  let failuresInARow = 0;
  let isPaused = false;
  let timer: { id: ReturnType<typeof setTimeout>; dueAt: number } | null = null;

  function setState(next: SyncState): void {
    state = next;
    for (const listener of listeners) listener();
  }

  /** There is a single timer, and the earliest request keeps it. */
  function schedule(delay: number): void {
    const dueAt = Date.now() + delay;
    if (isPaused || (timer !== null && timer.dueAt <= dueAt)) return;
    cancelTimer();
    const id = setTimeout(() => {
      timer = null;
      void syncNow();
    }, delay);
    timer = { id, dueAt };
  }

  function cancelTimer(): void {
    if (timer !== null) clearTimeout(timer.id);
    timer = null;
  }

  async function attempt(): Promise<void> {
    setState({ ...state, isSyncing: true });
    let failure: RequestFailure | null = null;
    try {
      await synchronize();
      failuresInARow = 0;
    } catch (error) {
      failuresInARow += 1;
      failure = error instanceof RequestError ? error.failure : 'error';
      if (failure === 'error') console.error('Synchronization failed', error);
    }
    setState({ isSyncing: false, failure });
  }

  function nextDelay(): number {
    if (state.failure === null) return SYNC_INTERVAL_MS;
    // Trying again does not fix a wrong key; saving another one does.
    if (state.failure === 'unauthorized') return LAST_RETRY_MS;
    return Math.min(FIRST_RETRY_MS * 2 ** (failuresInARow - 1), LAST_RETRY_MS);
  }

  async function run(): Promise<void> {
    let answered: number;
    do {
      answered = requests;
      await attempt();
    } while (requests > answered);
    running = null;
    schedule(nextDelay());
  }

  /** Never runs twice at once: a request in the middle of a run repeats it when it ends. */
  function syncNow(): Promise<void> {
    requests += 1;
    if (running !== null) return running;
    cancelTimer();
    running = run();
    return running;
  }

  return {
    syncNow,
    syncSoon(): void {
      schedule(DELAY_AFTER_SAVING_MS);
    },
    pause(): void {
      isPaused = true;
      cancelTimer();
    },
    resume(): Promise<void> {
      isPaused = false;
      return syncNow();
    },
    getState: (): SyncState => state,
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

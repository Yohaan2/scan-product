import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RequestError } from '../../shared/api-client.ts';
import {
  createSyncEngine,
  DELAY_AFTER_SAVING_MS,
  LAST_RETRY_MS,
  SYNC_INTERVAL_MS,
} from './sync-engine.ts';

const synchronize = vi.fn<() => Promise<void>>();
const offline = () => Promise.reject(new RequestError('offline', 'offline'));

/** Takes some time, like a real request. */
const slowly = () => new Promise<void>((resolve) => setTimeout(resolve, 100));

beforeEach(() => {
  vi.useFakeTimers();
  synchronize.mockReset().mockResolvedValue();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createSyncEngine', () => {
  it('repeats every minute while everything goes well', async () => {
    const engine = createSyncEngine(synchronize);
    await engine.syncNow();
    await vi.advanceTimersByTimeAsync(3 * SYNC_INTERVAL_MS);
    expect(synchronize).toHaveBeenCalledTimes(4);
  });

  it('never runs twice at once and repeats once for the requests made meanwhile', async () => {
    let running = 0;
    let mostAtOnce = 0;
    synchronize.mockImplementation(async () => {
      running += 1;
      mostAtOnce = Math.max(mostAtOnce, running);
      await slowly();
      running -= 1;
    });
    const engine = createSyncEngine(synchronize);
    void engine.syncNow();
    await vi.advanceTimersByTimeAsync(50);
    void engine.syncNow();
    void engine.syncNow();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(mostAtOnce).toBe(1);
    expect(synchronize).toHaveBeenCalledTimes(2);
  });

  it('groups the changes saved in a few seconds', async () => {
    const engine = createSyncEngine(synchronize);
    engine.syncSoon();
    await vi.advanceTimersByTimeAsync(DELAY_AFTER_SAVING_MS / 2);
    engine.syncSoon();
    await vi.advanceTimersByTimeAsync(DELAY_AFTER_SAVING_MS);
    expect(synchronize).toHaveBeenCalledOnce();
  });

  it('sends soon what was saved during a run', async () => {
    synchronize.mockImplementation(slowly);
    const engine = createSyncEngine(synchronize);
    void engine.syncNow();
    engine.syncSoon();
    await vi.advanceTimersByTimeAsync(DELAY_AFTER_SAVING_MS + 200);
    expect(synchronize).toHaveBeenCalledTimes(2);
  });

  it('waits longer after each failure and goes back to normal when it works', async () => {
    synchronize.mockImplementation(offline);
    const engine = createSyncEngine(synchronize);
    await engine.syncNow();
    expect(engine.getState()).toEqual({ isSyncing: false, failure: 'offline' });

    for (const [seconds, calls] of [
      [5, 2],
      [10, 3],
      [20, 4],
    ] as const) {
      await vi.advanceTimersByTimeAsync(seconds * 1_000 - 1);
      expect(synchronize).toHaveBeenCalledTimes(calls - 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(synchronize).toHaveBeenCalledTimes(calls);
    }

    synchronize.mockResolvedValue();
    await engine.syncNow();
    expect(engine.getState().failure).toBeNull();
    await vi.advanceTimersByTimeAsync(SYNC_INTERVAL_MS);
    expect(synchronize).toHaveBeenCalledTimes(6);
  });

  it('never waits more than five minutes', async () => {
    synchronize.mockImplementation(offline);
    const engine = createSyncEngine(synchronize);
    await engine.syncNow();
    await vi.advanceTimersByTimeAsync(10 * LAST_RETRY_MS);
    synchronize.mockClear();
    await vi.advanceTimersByTimeAsync(LAST_RETRY_MS);
    expect(synchronize).toHaveBeenCalledOnce();
  });

  it('does not insist with a wrong access key', async () => {
    synchronize.mockRejectedValue(new RequestError('unauthorized', 'wrong key'));
    const engine = createSyncEngine(synchronize);
    await engine.syncNow();
    await vi.advanceTimersByTimeAsync(LAST_RETRY_MS - 1);
    expect(synchronize).toHaveBeenCalledOnce();
    expect(engine.getState().failure).toBe('unauthorized');
  });

  it('stops in the background and runs at once on return', async () => {
    const engine = createSyncEngine(synchronize);
    await engine.syncNow();
    engine.pause();
    engine.syncSoon();
    await vi.advanceTimersByTimeAsync(5 * SYNC_INTERVAL_MS);
    expect(synchronize).toHaveBeenCalledOnce();
    await engine.resume();
    expect(synchronize).toHaveBeenCalledTimes(2);
  });
});

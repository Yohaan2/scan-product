import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Reading } from './barcode-reader.ts';
import { FRAME_INTERVAL_MS, MAX_CONSECUTIVE_FAILURES, startScanLoop } from './scan-loop.ts';

const read = (rawValue: string, format: Reading['format'] = 'ean_13'): Reading => ({
  rawValue,
  format,
});

const onAccept = vi.fn();
const onFailure = vi.fn();

function start(readFrame: () => Promise<Reading | null>): () => void {
  return startScanLoop({ readFrame, onAccept, onFailure });
}

/** Gives one result per frame, and nothing once they run out. */
function frames(...results: (Reading | null)[]) {
  return vi.fn(() => Promise.resolve(results.shift() ?? null));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('startScanLoop', () => {
  it('accepts a code after two equal readings and then stops', async () => {
    const readFrame = frames(null, read('96385074'), null, read('96385074'), read('96385074'));
    start(readFrame);
    await vi.advanceTimersByTimeAsync(2 * FRAME_INTERVAL_MS);
    expect(onAccept).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10 * FRAME_INTERVAL_MS);
    expect(onAccept).toHaveBeenCalledExactlyOnceWith(read('96385074'));
    expect(readFrame).toHaveBeenCalledTimes(4);
  });

  it('does not accept two different readings', async () => {
    start(frames(read('96385074'), read('7501234567893'), read('96385074')));
    await vi.advanceTimersByTimeAsync(10 * FRAME_INTERVAL_MS);
    expect(onAccept).not.toHaveBeenCalled();
  });

  it('treats 12 and 13 digit readings of a UPC-A as equal', async () => {
    start(frames(read('036000291452', 'upc_a'), read('0036000291452')));
    await vi.advanceTimersByTimeAsync(FRAME_INTERVAL_MS);
    expect(onAccept).toHaveBeenCalledOnce();
  });

  it('never overlaps readings, even when one is slow', async () => {
    let running = 0;
    let mostAtOnce = 0;
    const readFrame = vi.fn(async () => {
      running += 1;
      mostAtOnce = Math.max(mostAtOnce, running);
      await new Promise((resolve) => setTimeout(resolve, 5 * FRAME_INTERVAL_MS));
      running -= 1;
      return null;
    });
    start(readFrame);
    await vi.advanceTimersByTimeAsync(20 * FRAME_INTERVAL_MS);
    expect(mostAtOnce).toBe(1);
    expect(readFrame.mock.calls.length).toBeGreaterThan(2);
  });

  it('ignores a reading that arrives after stopping', async () => {
    const stop = start(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      return read('96385074');
    });
    await vi.advanceTimersByTimeAsync(15);
    stop();
    await vi.advanceTimersByTimeAsync(10 * FRAME_INTERVAL_MS);
    expect(onAccept).not.toHaveBeenCalled();
  });

  it('survives isolated failures but reports a reader that never works', async () => {
    let calls = 0;
    const stop = start(() => {
      calls += 1;
      return calls % 2 === 0 ? Promise.reject(new Error('frame')) : Promise.resolve(null);
    });
    await vi.advanceTimersByTimeAsync(3 * MAX_CONSECUTIVE_FAILURES * FRAME_INTERVAL_MS);
    expect(onFailure).not.toHaveBeenCalled();
    stop();

    start(() => Promise.reject(new Error('broken')));
    await vi.advanceTimersByTimeAsync(3 * MAX_CONSECUTIVE_FAILURES * FRAME_INTERVAL_MS);
    expect(onFailure).toHaveBeenCalledOnce();
  });
});

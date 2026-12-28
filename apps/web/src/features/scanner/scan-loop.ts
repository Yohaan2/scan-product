import { normalizeBarcode } from '@product-scan/shared';
import type { Reading } from './barcode-reader.ts';

/** About nine frames per second: quick to the eye without draining the battery. */
export const FRAME_INTERVAL_MS = 110;

/** Isolated failures are normal while the camera settles; this many in a row are not. */
export const MAX_CONSECUTIVE_FAILURES = 15;

interface ScanLoopOptions {
  /** Reads the current frame. The next one waits until this one is done. */
  readFrame: () => Promise<Reading | null>;
  /** Called once, after two equal readings in a row. */
  onAccept: (reading: Reading) => void;
  onFailure: () => void;
}

/** Returns a function that stops the loop. */
export function startScanLoop({ readFrame, onAccept, onFailure }: ScanLoopOptions): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previousValue: string | null = null;
  let failures = 0;

  async function scanFrame(): Promise<void> {
    const startedAt = performance.now();
    let reading: Reading | null = null;
    try {
      reading = await readFrame();
      failures = 0;
    } catch {
      failures += 1;
    }
    if (stopped) return;

    if (failures >= MAX_CONSECUTIVE_FAILURES) {
      onFailure();
      return;
    }
    if (reading !== null) {
      const { value } = normalizeBarcode(reading.rawValue, reading.format);
      if (value === previousValue) {
        onAccept(reading);
        return;
      }
      previousValue = value;
    }

    const elapsed = performance.now() - startedAt;
    timer = setTimeout(() => void scanFrame(), Math.max(0, FRAME_INTERVAL_MS - elapsed));
  }

  void scanFrame();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

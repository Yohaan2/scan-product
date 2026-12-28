import type { Page } from '@playwright/test';

const LEFT_ODD = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
];
const RIGHT = LEFT_ODD.map((bits) => bits.replace(/./g, (bit) => (bit === '0' ? '1' : '0')));
const LEFT_EVEN = RIGHT.map((bits) => Array.from(bits).reverse().join(''));
const PARITY = [
  'OOOOOO',
  'OOEOEE',
  'OOEEOE',
  'OOEEEO',
  'OEOOEE',
  'OEEOOE',
  'OEEEOO',
  'OEOEOE',
  'OEOEEO',
  'OEEOEO',
];

/** The bars of an EAN-13, where `1` is black. A UPC-A is an EAN-13 that starts with zero. */
function encodeEan13(code: string): string {
  const digits = Array.from(code, Number);
  const parity = PARITY[digits[0] ?? 0] ?? '';
  const left = digits
    .slice(1, 7)
    .map((digit, index) => (parity[index] === 'O' ? LEFT_ODD : LEFT_EVEN)[digit]);
  const right = digits.slice(7).map((digit) => RIGHT[digit]);
  return `101${left.join('')}01010${right.join('')}101`;
}

/**
 * Replaces the camera with a canvas that shows a real barcode, so that the whole path is
 * exercised, reader included. `window.openTracks` lists the tracks still on.
 */
export async function useFakeCamera(page: Page, code: string): Promise<void> {
  await page.addInitScript((bars: string) => {
    const tracks: MediaStreamTrack[] = [];
    Object.assign(window, {
      openTracks: () => tracks.filter((track) => track.readyState === 'live').length,
    });

    navigator.mediaDevices.getUserMedia = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const context = canvas.getContext('2d');
      const draw = () => {
        if (context === null) return;
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = 'black';
        Array.from(bars).forEach((bar, index) => {
          if (bar === '1') context.fillRect(130 + index * 4, 140, 4, 200);
        });
      };
      draw();
      setInterval(draw, 50);
      const stream = canvas.captureStream(20);
      tracks.push(...stream.getTracks());
      return Promise.resolve(stream);
    };
  }, encodeEan13(code));
}

export async function useBrokenCamera(page: Page, errorName: string): Promise<void> {
  await page.addInitScript((name: string) => {
    // Defined whole because Playwright's WebKit has no `mediaDevices` on Windows.
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia: () => Promise.reject(new DOMException('', name)) },
    });
  }, errorName);
}

/** Pretends that the browser has its own detector, like Chrome on Android. */
export async function useNativeDetector(
  page: Page,
  result: { rawValue: string; format: string },
): Promise<void> {
  await page.addInitScript((detected: { rawValue: string; format: string }) => {
    class FakeDetector {
      static getSupportedFormats() {
        return Promise.resolve(['ean_13', 'upc_a', 'upc_e']);
      }
      detect() {
        const boundingBox = { x: 0, y: 0, width: 10, height: 10 };
        return Promise.resolve([{ ...detected, boundingBox }]);
      }
    }
    Object.assign(window, { BarcodeDetector: FakeDetector });
  }, result);
}

export function countOpenTracks(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { openTracks: () => number }).openTracks());
}

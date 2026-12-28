import { BARCODE_FORMATS, type BarcodeFormat } from '@product-scan/shared';
import { pickClosestToCenter } from './pick-closest-to-center.ts';

export interface Reading {
  rawValue: string;
  format: BarcodeFormat;
}

/** What the rest of the app knows about detection, whoever does it underneath. */
export interface BarcodeReader {
  /** Resolves to null when the frame shows no barcode. */
  read: (video: HTMLVideoElement) => Promise<Reading | null>;
}

interface DetectorResult {
  rawValue: string;
  format: string;
  boundingBox: { x: number; y: number; width: number; height: number };
}

interface DetectorClass {
  new (options: { formats: BarcodeFormat[] }): {
    detect: (source: HTMLVideoElement) => Promise<DetectorResult[]>;
  };
  getSupportedFormats: () => Promise<readonly string[]>;
}

let cachedReader: Promise<BarcodeReader> | undefined;

/** Loads the reader once. A failed load is forgotten, so that it can be retried. */
export function loadBarcodeReader(): Promise<BarcodeReader> {
  cachedReader ??= createBarcodeReader().catch((error: unknown) => {
    cachedReader = undefined;
    throw error;
  });
  return cachedReader;
}

async function createBarcodeReader(): Promise<BarcodeReader> {
  const { Detector, formats } =
    (await findNativeDetector()) ?? (await import('./zxing-detector.ts')).zxingDetector;
  const detector = new Detector({ formats });

  return {
    async read(video) {
      const results = await detector.detect(video);
      const result = pickClosestToCenter(results, video.videoWidth, video.videoHeight);
      return result === undefined || !isBarcodeFormat(result.format)
        ? null
        : { rawValue: result.rawValue, format: result.format };
    },
  };
}

export interface DetectorSource {
  Detector: DetectorClass;
  formats: BarcodeFormat[];
}

async function findNativeDetector(): Promise<DetectorSource | null> {
  const { BarcodeDetector: Detector } = globalThis as { BarcodeDetector?: DetectorClass };
  if (Detector === undefined) return null;

  try {
    // Some devices expose the class without a working service behind it.
    const supported = await Detector.getSupportedFormats();
    if (!supported.includes('ean_13')) return null;
    return { Detector, formats: BARCODE_FORMATS.filter((format) => supported.includes(format)) };
  } catch {
    return null;
  }
}

function isBarcodeFormat(format: string): format is BarcodeFormat {
  return (BARCODE_FORMATS as readonly string[]).includes(format);
}

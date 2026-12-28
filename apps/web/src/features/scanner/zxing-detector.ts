import { BARCODE_FORMATS } from '@product-scan/shared';
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import type { DetectorSource } from './barcode-reader.ts';

// The default location is a CDN, which would leave the scanner useless without a connection.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
});

export const zxingDetector: DetectorSource = {
  Detector: BarcodeDetector,
  formats: [...BARCODE_FORMATS],
};

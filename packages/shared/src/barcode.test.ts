import { describe, expect, it } from 'vitest';
import { normalizeBarcode, type BarcodeFormat } from './barcode.ts';

describe('normalizeBarcode', () => {
  it.each<[string, string, BarcodeFormat | undefined, string]>([
    ['UPC-A read as 12 digits', '036000291452', 'upc_a', '0036000291452'],
    ['UPC-A read as 13 digits', '0036000291452', 'ean_13', '0036000291452'],
    ['UPC-A typed by hand', '036000291452', undefined, '0036000291452'],
    ['UPC-A typed with spaces', ' 0 36000 29145 2 ', undefined, '0036000291452'],
    ['UPC-E, pattern 0', '01234505', 'upc_e', '0012000003455'],
    ['UPC-E, pattern 1', '04252614', 'upc_e', '0042100005264'],
    ['UPC-E, pattern 3', '01234531', 'upc_e', '0012300000451'],
    ['UPC-E, pattern 4', '01234543', 'upc_e', '0012340000053'],
    ['UPC-E, patterns 5 to 9', '01234565', 'upc_e', '0012345000065'],
    ['UPC-E already expanded', '0042100005264', 'upc_e', '0042100005264'],
    ['EAN-8', '96385074', 'ean_8', '96385074'],
    ['EAN-13', '7501234567893', 'ean_13', '7501234567893'],
  ])('%s', (_case, raw, format, value) => {
    expect(normalizeBarcode(raw, format)).toEqual({ value, checkDigit: 'valid' });
  });

  it.each<[string, string, BarcodeFormat | undefined]>([
    ['EAN-13', '7501234567890', undefined],
    ['EAN-8', '96385075', undefined],
    ['UPC-A', '036000291453', undefined],
    ['UPC-E', '04252615', 'upc_e'],
  ])('keeps a %s with a wrong check digit and reports it', (_case, raw, format) => {
    expect(normalizeBarcode(raw, format)).toEqual({ value: raw, checkDigit: 'invalid' });
  });

  it.each<[string, BarcodeFormat | undefined]>([
    ['LOTE-00a7', 'code_128'],
    ['7501234567890', 'code_128'],
    ['12345', undefined],
  ])('keeps %s as is when it has no check digit', (raw, format) => {
    expect(normalizeBarcode(raw, format)).toEqual({ value: raw, checkDigit: 'none' });
  });

  it.each<[string, BarcodeFormat]>([
    ['036000291452', 'upc_a'],
    ['036000291452', 'code_128'],
    ['04252614', 'upc_e'],
    ['04252615', 'upc_e'],
    ['96385074', 'ean_8'],
    ['LOTE 00a7', 'code_128'],
  ])('gives the same value when %s (%s) is normalized again without a format', (raw, format) => {
    const { value } = normalizeBarcode(raw, format);
    expect(normalizeBarcode(value).value).toBe(value);
  });
});

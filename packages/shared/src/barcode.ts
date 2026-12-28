export const BARCODE_FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] as const;

export type BarcodeFormat = (typeof BARCODE_FORMATS)[number];

/** `none` means the code belongs to a symbology without a GTIN check digit. */
export type CheckDigitStatus = 'valid' | 'invalid' | 'none';

export interface NormalizedBarcode {
  value: string;
  checkDigit: CheckDigitStatus;
}

/**
 * Returns the single form in which a barcode is stored and searched.
 *
 * It must stay idempotent: the API normalizes again without knowing the scanned format.
 * That is also why a 12-digit UPC-A is converted whatever the format says.
 */
export function normalizeBarcode(raw: string, format?: BarcodeFormat): NormalizedBarcode {
  const code = raw.replace(/\s/g, '');

  if (format === 'upc_e' && /^\d{8}$/.test(code)) {
    const upcA = expandUpcE(code);
    return hasValidCheckDigit(upcA)
      ? { value: `0${upcA}`, checkDigit: 'valid' }
      : { value: code, checkDigit: 'invalid' };
  }

  if (/^\d{12}$/.test(code) && hasValidCheckDigit(code)) {
    return { value: `0${code}`, checkDigit: 'valid' };
  }

  if (format === 'code_128' || !/^(\d{8}|\d{12,13})$/.test(code)) {
    return { value: code, checkDigit: 'none' };
  }

  return { value: code, checkDigit: hasValidCheckDigit(code) ? 'valid' : 'invalid' };
}

/** GTIN check: weights alternate 1, 3, 1... starting from the check digit on the right. */
function hasValidCheckDigit(digits: string): boolean {
  const sum = Array.from(digits)
    .reverse()
    .reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
  return sum % 10 === 0;
}

/** Restores the zeros that UPC-E suppresses; its sixth data digit says where they were. */
function expandUpcE(code: string): string {
  const numberSystem = code.slice(0, 1);
  const data = code.slice(1, 7);
  const pattern = data.slice(5);
  const check = code.slice(7);

  const body = ((): string => {
    switch (pattern) {
      case '0':
      case '1':
      case '2':
        return `${data.slice(0, 2)}${pattern}0000${data.slice(2, 5)}`;
      case '3':
        return `${data.slice(0, 3)}00000${data.slice(3, 5)}`;
      case '4':
        return `${data.slice(0, 4)}00000${data.slice(4, 5)}`;
      default:
        return `${data.slice(0, 5)}0000${pattern}`;
    }
  })();

  return `${numberSystem}${body}${check}`;
}

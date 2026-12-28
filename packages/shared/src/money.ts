/** Fifteen digits: the most that always fits in a safe integer. */
export const MAX_PRICE_CENTS = 999_999_999_999_999;

export const RATE_DECIMALS = 8;

/**
 * Formats cents as `1.250,50`. Done by hand because `Intl` varies with the ICU data of each
 * device and Spanish locales may omit the separator in four-digit amounts.
 */
export function formatAmount(cents: number | bigint): string {
  const digits = BigInt(cents).toString().padStart(3, '0');
  return `${groupThousands(digits.slice(0, -2))},${digits.slice(-2)}`;
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+$)/g, '.');
}

export function formatBolivars(cents: number | bigint): string {
  return `Bs. ${formatAmount(cents)}`;
}

export function formatDollars(cents: number | bigint): string {
  return `$ ${formatAmount(cents)}`;
}

/**
 * Reads a point-of-sale style field, where digits enter from the cents: `125050` and
 * `1.250,50` are both 125050. Digits beyond the maximum price are ignored.
 */
export function parseCentsInput(input: string): number {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '');
  return Number(digits.slice(0, String(MAX_PRICE_CENTS).length));
}

/**
 * Converts bolivar cents to dollar cents, rounding half up. The rate is a decimal string that
 * already passed `vesPerUsdSchema`; integers keep the division exact.
 */
export function convertToDollarCents(priceCents: number, vesPerUsd: string): bigint {
  const [whole = '', fraction = ''] = vesPerUsd.split('.');
  const scaledRate = BigInt(whole + fraction.padEnd(RATE_DECIMALS, '0'));
  const scaledPrice = BigInt(priceCents) * 10n ** BigInt(RATE_DECIMALS);
  return (scaledPrice * 2n + scaledRate) / (scaledRate * 2n);
}

/** Formats `949.22260000` as `949,2226`, with two decimals at least. */
export function formatRate(vesPerUsd: string): string {
  const [whole = '', fraction = ''] = vesPerUsd.split('.');
  return `${groupThousands(whole)},${fraction.replace(/0+$/, '').padEnd(2, '0')}`;
}

/**
 * Turns `1.104,41`, `1104,41` or `1104.41` into the decimal string `1104.41`. Returns null when it
 * is not a rate, and also for `1.104`, which could be read as a thousand or as one.
 */
export function parseRateInput(input: string): string | null {
  const text = input.trim();
  if (/^\d+([.,]\d+)?$/.test(text)) {
    return /^\d+\.\d{3}$/.test(text) ? null : text.replace(',', '.');
  }
  return /^\d{1,3}(\.\d{3})+,\d+$/.test(text) ? text.replaceAll('.', '').replace(',', '.') : null;
}

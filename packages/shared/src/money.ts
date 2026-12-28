/** Fifteen digits: the most that always fits in a safe integer. */
export const MAX_PRICE_CENTS = 999_999_999_999_999;

export const RATE_DECIMALS = 8;

/**
 * Formats cents as `1.250,50`. Done by hand because `Intl` varies with the ICU data of each
 * device and Spanish locales may omit the separator in four-digit amounts.
 */
export function formatAmount(cents: number | bigint): string {
  const digits = BigInt(cents).toString().padStart(3, '0');
  const whole = digits.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, '.');
  return `${whole},${digits.slice(-2)}`;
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

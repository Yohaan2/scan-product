import type { ExchangeRate } from '@product-scan/shared';

export type ProvidedRate = Pick<ExchangeRate, 'vesPerUsd' | 'effectiveAt'>;

/** Where the dollar rate comes from. */
export interface ExchangeRateProvider {
  /** Saved with each rate, to know who gave it. */
  readonly source: string;
  readonly acceptsManualRate: boolean;
  /** Null when there is nowhere to ask. Rejects when the answer cannot be trusted. */
  fetchRate: () => Promise<ProvidedRate | null>;
}

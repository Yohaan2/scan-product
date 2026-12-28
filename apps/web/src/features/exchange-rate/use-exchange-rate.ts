import type { ExchangeRate } from '@product-scan/shared';
import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta } from '../../db/meta-repository.ts';
import { isRateOld } from './rate-date.ts';

export interface CurrentRate extends ExchangeRate {
  isOld: boolean;
}

interface ExchangeRateState {
  /** Null until this phone receives one. */
  rate: CurrentRate | null;
  acceptsManualRate: boolean;
}

/** Undefined while loading. */
export function useExchangeRate(): ExchangeRateState | undefined {
  return useLiveQuery(async () => {
    const saved = await getMeta('exchangeRate');
    const rate = saved?.rate ?? null;
    return {
      rate: rate && { ...rate, isOld: isRateOld(rate.effectiveAt) },
      acceptsManualRate: saved?.acceptsManualRate ?? false,
    };
  });
}

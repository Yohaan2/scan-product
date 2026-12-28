import type { ExchangeRateProvider } from './exchange-rate-provider.ts';
import { createHttpRateProvider } from './http-rate-provider.ts';
import { createManualRateProvider } from './manual-rate-provider.ts';

export type RateProviderKind = 'manual' | 'http';

export function createRateProvider(kind: RateProviderKind): ExchangeRateProvider {
  return kind === 'manual' ? createManualRateProvider() : createHttpRateProvider();
}

import type { ExchangeRateProvider } from './exchange-rate-provider.ts';

/** The rate is typed in Ajustes, so there is nobody to ask. */
export function createManualRateProvider(): ExchangeRateProvider {
  return {
    source: 'manual',
    acceptsManualRate: true,
    fetchRate: () => Promise.resolve(null),
  };
}

import type { ExchangeRate, ExchangeRateResponse } from '@product-scan/shared';
import type { Logger } from 'pino';
import type { ExchangeRateRepository } from './exchange-rate-repository.ts';
import type { ExchangeRateProvider } from './providers/exchange-rate-provider.ts';

const RENEW_AFTER_MS = 6 * 60 * 60_000;
/** While the provider is down, phones should not wait for it on every request. */
const RETRY_AFTER_MS = 60_000;

interface Dependencies {
  repository: ExchangeRateRepository;
  provider: ExchangeRateProvider;
  logger: Logger;
}

export type ExchangeRateService = ReturnType<typeof createExchangeRateService>;

export function createExchangeRateService({ repository, provider, logger }: Dependencies) {
  const { acceptsManualRate, source } = provider;
  let renewal: Promise<ExchangeRate | null> | null = null;
  let retryAt = 0;

  function needsRenewal(rate: ExchangeRate | null): boolean {
    if (Date.now() < retryAt) return false;
    // A rate from another source is left over from before the provider was changed.
    if (rate?.source !== source) return true;
    return Date.now() - Date.parse(rate.fetchedAt) > RENEW_AFTER_MS;
  }

  /** Null when the provider fails: the last known rate is still useful. */
  async function renew(): Promise<ExchangeRate | null> {
    try {
      const provided = await provider.fetchRate();
      if (provided === null) return null;
      return await repository.save({ ...provided, source, fetchedAt: new Date().toISOString() });
    } catch (error) {
      retryAt = Date.now() + RETRY_AFTER_MS;
      logger.warn({ err: error }, 'The exchange rate could not be renewed');
      return null;
    }
  }

  return {
    acceptsManualRate,

    async getCurrent(): Promise<ExchangeRateResponse> {
      const saved = await repository.findLatest();
      if (!needsRenewal(saved)) return { rate: saved, acceptsManualRate };

      // Phones that ask at the same time share one request to the provider.
      renewal ??= renew().finally(() => {
        renewal = null;
      });
      return { rate: (await renewal) ?? saved, acceptsManualRate };
    },

    async saveManual(vesPerUsd: string): Promise<ExchangeRateResponse> {
      const now = new Date().toISOString();
      const rate = await repository.save({ vesPerUsd, source, effectiveAt: now, fetchedAt: now });
      return { rate, acceptsManualRate };
    },
  };
}

import { RATE_DECIMALS, vesPerUsdSchema } from '@product-scan/shared';
import { z } from 'zod';
import type { ExchangeRateProvider } from './exchange-rate-provider.ts';

/** Everything that depends on DolarApi is in this file. It does not need a key. */
const DOLAR_API_URL = 'https://ve.dolarapi.com/v1/dolares/oficial';
const SOURCE = 'dolarapi-oficial';
const TIMEOUT_MS = 5_000;

const responseSchema = z
  .object({
    moneda: z.literal('USD'),
    fuente: z.literal('oficial'),
    promedio: z.number(),
    fechaActualizacion: z.iso.datetime({ offset: true }),
  })
  .transform(({ promedio, fechaActualizacion }) => ({
    vesPerUsd: vesPerUsdSchema.parse(promedio.toFixed(RATE_DECIMALS)),
    effectiveAt: new Date(fechaActualizacion).toISOString(),
  }));

export function createHttpRateProvider({
  url = DOLAR_API_URL,
  timeoutMs = TIMEOUT_MS,
} = {}): ExchangeRateProvider {
  return {
    source: SOURCE,
    acceptsManualRate: false,
    async fetchRate() {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new Error(`The rate API answered ${String(response.status)}`);
      return responseSchema.parse(await response.json());
    },
  };
}

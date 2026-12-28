import { exchangeRateResponseSchema, parseRateInput, vesPerUsdSchema } from '@product-scan/shared';
import { setMeta } from '../../db/meta-repository.ts';
import { RequestError, requestApi, type RequestFailure } from '../../shared/api-client.ts';

const PATH = '/api/exchange-rate';

/**
 * Brings the rate of the server. It never rejects: without a new rate the last one is still
 * shown with its date, and products must synchronize anyway.
 */
export async function refreshExchangeRate(): Promise<void> {
  try {
    const response = await requestApi({
      method: 'GET',
      path: PATH,
      responseSchema: exchangeRateResponseSchema,
    });
    await setMeta('exchangeRate', response);
  } catch (error) {
    // Synchronizing already reports the other failures.
    const isKnown = error instanceof RequestError && error.failure !== 'error';
    if (!isKnown) console.error('The exchange rate could not be updated', error);
  }
}

export type SaveRateResult = 'saved' | 'invalid' | RequestFailure;

/** Goes straight to the server, which shares it with the other phones. */
export async function saveManualRate(input: string): Promise<SaveRateResult> {
  const { data: vesPerUsd } = vesPerUsdSchema.safeParse(parseRateInput(input));
  if (vesPerUsd === undefined) return 'invalid';

  try {
    const response = await requestApi({
      method: 'PUT',
      path: PATH,
      body: { vesPerUsd },
      responseSchema: exchangeRateResponseSchema,
    });
    await setMeta('exchangeRate', response);
    return 'saved';
  } catch (error) {
    return error instanceof RequestError ? error.failure : 'error';
  }
}

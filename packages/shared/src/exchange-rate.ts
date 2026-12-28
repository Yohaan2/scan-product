import { z } from 'zod';
import { timestampSchema } from './product.ts';

/** Decimal string that fits `numeric(18,8)`. It is never turned into a float. */
export const vesPerUsdSchema = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,8})?$/, 'Escribe una tasa válida')
  .refine((rate) => /[1-9]/.test(rate), 'La tasa debe ser mayor que cero');

export const exchangeRateSchema = z.object({
  vesPerUsd: vesPerUsdSchema,
  source: z.string().min(1),
  effectiveAt: timestampSchema,
  fetchedAt: timestampSchema,
});

export const exchangeRateResponseSchema = z.object({
  /** Null until the first rate is saved. */
  rate: exchangeRateSchema.nullable(),
  /** False when the server gets the rate by itself. */
  acceptsManualRate: z.boolean(),
});

export const manualRateInputSchema = z.object({ vesPerUsd: vesPerUsdSchema });

export type ExchangeRate = z.infer<typeof exchangeRateSchema>;
export type ExchangeRateResponse = z.infer<typeof exchangeRateResponseSchema>;
export type ManualRateInput = z.infer<typeof manualRateInputSchema>;

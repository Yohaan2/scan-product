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

/** `rate` is null until the first rate is saved. */
export const exchangeRateResponseSchema = z.object({ rate: exchangeRateSchema.nullable() });

export const manualRateInputSchema = z.object({ vesPerUsd: vesPerUsdSchema });

export type ExchangeRate = z.infer<typeof exchangeRateSchema>;
export type ExchangeRateResponse = z.infer<typeof exchangeRateResponseSchema>;
export type ManualRateInput = z.infer<typeof manualRateInputSchema>;

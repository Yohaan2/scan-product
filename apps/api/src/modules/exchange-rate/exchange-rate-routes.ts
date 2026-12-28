import { exchangeRateResponseSchema, manualRateInputSchema } from '@product-scan/shared';
import { Router } from 'express';
import { HttpError } from '../../middleware/http-error.ts';
import { parseBody } from '../../middleware/parse-body.ts';
import type { ExchangeRateService } from './exchange-rate-service.ts';

export function createExchangeRateRoutes(service: ExchangeRateService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(exchangeRateResponseSchema.parse(await service.getCurrent()));
  });

  router.put('/', async (req, res) => {
    if (!service.acceptsManualRate) {
      throw new HttpError(409, 'manual_rate_disabled', 'La tasa se actualiza sola');
    }
    const { vesPerUsd } = parseBody(manualRateInputSchema, req.body);
    res.json(exchangeRateResponseSchema.parse(await service.saveManual(vesPerUsd)));
  });

  return router;
}

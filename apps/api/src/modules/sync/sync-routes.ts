import { syncRequestSchema, syncResponseSchema } from '@product-scan/shared';
import { Router } from 'express';
import { parseBody } from '../../middleware/parse-body.ts';
import type { SyncService } from './sync-service.ts';

export function createSyncRoutes(service: SyncService): Router {
  const router = Router();
  router.post('/', async (req, res) => {
    const response = await service.sync(parseBody(syncRequestSchema, req.body));
    res.json(syncResponseSchema.parse(response));
  });
  return router;
}

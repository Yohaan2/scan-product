import { Router } from 'express';
import { HttpError } from '../../middleware/http-error.ts';
import type { HealthService } from './health-service.ts';

export function createHealthRoutes(service: HealthService): Router {
  const router = Router();
  router.get('/', async (req, res) => {
    try {
      await service.check();
    } catch (error) {
      req.log.error({ err: error }, 'Database check failed');
      throw new HttpError(503, 'database_unavailable', 'La base de datos no responde');
    }
    res.json({ status: 'ok' });
  });
  return router;
}

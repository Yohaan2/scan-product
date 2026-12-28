import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import type { Config } from './config/env.ts';
import type { Database } from './db/client.ts';
import { requireAccessKey } from './middleware/access-key.ts';
import { errorHandler, notFound } from './middleware/error-handler.ts';
import { limitRequests } from './middleware/limit-requests.ts';
import { logRequests } from './middleware/log-requests.ts';
import { createExchangeRateRepository } from './modules/exchange-rate/exchange-rate-repository.ts';
import { createExchangeRateRoutes } from './modules/exchange-rate/exchange-rate-routes.ts';
import { createExchangeRateService } from './modules/exchange-rate/exchange-rate-service.ts';
import type { ExchangeRateProvider } from './modules/exchange-rate/providers/exchange-rate-provider.ts';
import { createHealthRoutes } from './modules/health/health-routes.ts';
import { createHealthService } from './modules/health/health-service.ts';
import { createSyncRoutes } from './modules/sync/sync-routes.ts';
import { createSyncService } from './modules/sync/sync-service.ts';

export type AppConfig = Pick<Config, 'accessKey' | 'trustProxyHops' | 'rateLimitPerMinute'>;

interface AppDependencies {
  db: Database;
  config: AppConfig;
  rateProvider: ExchangeRateProvider;
  logger: Logger;
}

export function createApp({ db, config, rateProvider, logger }: AppDependencies): Express {
  const app = express();
  app.set('trust proxy', config.trustProxyHops);
  app.set('etag', false);

  app.use(logRequests(logger));
  app.use(helmet());
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(limitRequests(config.rateLimitPerMinute));

  app.use('/api/health', createHealthRoutes(createHealthService(db)));

  if (config.accessKey !== null) app.use(requireAccessKey(config.accessKey));
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/sync', createSyncRoutes(createSyncService(db)));
  app.use(
    '/api/exchange-rate',
    createExchangeRateRoutes(
      createExchangeRateService({
        repository: createExchangeRateRepository(db),
        provider: rateProvider,
        logger,
      }),
    ),
  );

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

import { pino } from 'pino';
import { createApp } from './app.ts';
import { loadConfig } from './config/env.ts';
import { createDatabase, createPool } from './db/client.ts';
import { createRateProvider } from './modules/exchange-rate/providers/create-rate-provider.ts';

const config = loadConfig(process.env);
const logger = pino({ level: config.logLevel });

if (config.isProduction && config.accessKey === null) {
  logger.warn('APP_ACCESS_KEY is empty: anyone with the URL can change the products');
}

const pool = createPool(config.databaseUrl);
// Without a listener, losing an idle connection would stop the process.
pool.on('error', (error) => {
  logger.error({ err: error }, 'Idle database connection lost');
});

const app = createApp({
  db: createDatabase(pool),
  config,
  rateProvider: createRateProvider(config.rateProvider),
  logger,
});
const server = app.listen(config.port, (error) => {
  if (error) throw error;
  logger.info({ port: config.port }, 'API ready');
});

function shutDown(): void {
  logger.info('Shutting down');
  server.close(() => void pool.end());
}
process.once('SIGTERM', shutDown);
process.once('SIGINT', shutDown);

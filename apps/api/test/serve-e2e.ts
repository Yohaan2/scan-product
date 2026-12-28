import { Client } from 'pg';
import { prepareDatabase } from './prepare-database.ts';

/** The API that the browser tests use, with an empty database of its own. */
const databaseUrl = 'postgres://postgres:postgres@localhost:54329/product_scan_e2e';

await prepareDatabase(databaseUrl);
const client = new Client({ connectionString: databaseUrl });
await client.connect();
await client.query('truncate products, exchange_rates');
await client.end();

Object.assign(process.env, {
  DATABASE_URL: databaseUrl,
  PORT: '3100',
  APP_ACCESS_KEY: '',
  EXCHANGE_RATE_PROVIDER: 'manual',
  RATE_LIMIT_PER_MINUTE: '10000',
  LOG_LEVEL: 'warn',
});
await import('../src/server.ts');

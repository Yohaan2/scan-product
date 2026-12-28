import { Client } from 'pg';
import { runMigrations } from '../src/db/run-migrations.ts';
import { TEST_DATABASE_URL } from './database-url.ts';

export default async function setUp(): Promise<void> {
  await createDatabaseIfMissing();
  await runMigrations(TEST_DATABASE_URL);
}

async function createDatabaseIfMissing(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const name = url.pathname.slice(1);
  url.pathname = '/postgres';

  const client = new Client({ connectionString: url.href });
  try {
    await client.connect();
  } catch (error) {
    throw new Error('PostgreSQL is not running. Start it with `pnpm db:up`', { cause: error });
  }
  try {
    const { rowCount } = await client.query('select 1 from pg_database where datname = $1', [name]);
    if (rowCount === 0) await client.query(`create database ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
}

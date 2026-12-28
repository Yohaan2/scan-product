import { Client } from 'pg';
import { runMigrations } from '../src/db/run-migrations.ts';

/** Creates the database if it does not exist and brings its tables up to date. */
export async function prepareDatabase(databaseUrl: string): Promise<void> {
  const url = new URL(databaseUrl);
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
  await runMigrations(databaseUrl);
}

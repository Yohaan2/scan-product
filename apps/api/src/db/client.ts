import { drizzle, type NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';
import { Pool } from 'pg';

/** Either the database or an open transaction. */
export type Database = PgDatabase<NodePgQueryResultHKT>;

export function createPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 15_000,
  });
}

export function createDatabase(pool: Pool): Database {
  return drizzle({ client: pool });
}

import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createPool } from './client.ts';

export async function runMigrations(databaseUrl: string): Promise<void> {
  const pool = createPool(databaseUrl);
  try {
    // The build copies the folder next to the compiled file.
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: join(import.meta.dirname, 'migrations'),
    });
  } finally {
    await pool.end();
  }
}

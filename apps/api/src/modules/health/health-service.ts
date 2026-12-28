import { sql } from 'drizzle-orm';
import type { Database } from '../../db/client.ts';

export interface HealthService {
  /** Rejects when the database does not answer. */
  check: () => Promise<void>;
}

export function createHealthService(db: Database): HealthService {
  return {
    async check() {
      await db.execute(sql`select 1`);
    },
  };
}

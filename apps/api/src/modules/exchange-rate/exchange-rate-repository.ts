import type { ExchangeRate } from '@product-scan/shared';
import { desc } from 'drizzle-orm';
import type { Database } from '../../db/client.ts';
import { exchangeRates } from '../../db/schema.ts';

export type ExchangeRateRepository = ReturnType<typeof createExchangeRateRepository>;

export function createExchangeRateRepository(db: Database) {
  return {
    async findLatest(): Promise<ExchangeRate | null> {
      const [row] = await db.select().from(exchangeRates).orderBy(desc(exchangeRates.id)).limit(1);
      return row === undefined ? null : toExchangeRate(row);
    },

    async save(rate: ExchangeRate): Promise<ExchangeRate> {
      const [row] = await db
        .insert(exchangeRates)
        .values({
          ...rate,
          effectiveAt: new Date(rate.effectiveAt),
          fetchedAt: new Date(rate.fetchedAt),
        })
        .returning();
      if (row === undefined) throw new Error('The saved rate did not come back');
      return toExchangeRate(row);
    },
  };
}

function toExchangeRate(row: typeof exchangeRates.$inferSelect): ExchangeRate {
  return {
    vesPerUsd: row.vesPerUsd,
    source: row.source,
    effectiveAt: row.effectiveAt.toISOString(),
    fetchedAt: row.fetchedAt.toISOString(),
  };
}

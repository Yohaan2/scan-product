import { randomUUID } from 'node:crypto';
import { syncResponseSchema, type Product, type SyncResponse } from '@product-scan/shared';
import type { Express } from 'express';
import type { Pool } from 'pg';
import { pino } from 'pino';
import request from 'supertest';
import { createApp, type AppConfig } from '../src/app.ts';
import { createDatabase } from '../src/db/client.ts';
import type { ExchangeRateProvider } from '../src/modules/exchange-rate/providers/exchange-rate-provider.ts';
import { createManualRateProvider } from '../src/modules/exchange-rate/providers/manual-rate-provider.ts';

export function buildApp(
  pool: Pool,
  config: Partial<AppConfig> = {},
  rateProvider: ExchangeRateProvider = createManualRateProvider(),
): Express {
  return createApp({
    db: createDatabase(pool),
    config: { accessKey: null, trustProxyHops: 0, rateLimitPerMinute: 10_000, ...config },
    rateProvider,
    logger: pino({ level: 'silent' }),
  });
}

/** A date some minutes away from now. Negative is the past. */
export const minutesFromNow = (minutes: number): string =>
  new Date(Date.now() + minutes * 60_000).toISOString();

export function buildProduct(changes: Partial<Product> = {}): Product {
  const updatedAt = changes.updatedAt ?? minutesFromNow(-60);
  return {
    id: randomUUID(),
    barcode: null,
    name: 'Tomate',
    description: null,
    priceCents: 8500,
    unit: 'kg',
    createdAt: updatedAt,
    updatedAt,
    deletedAt: null,
    version: 0,
    ...changes,
  };
}

export async function sync(
  app: Express,
  changes: Product[] = [],
  cursor = 0,
): Promise<SyncResponse> {
  const response = await request(app).post('/api/sync').send({ cursor, changes });
  if (response.status !== 200) throw new Error(`${String(response.status)} ${response.text}`);
  return syncResponseSchema.parse(response.body);
}

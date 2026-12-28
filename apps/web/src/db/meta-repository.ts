import type { ExchangeRateResponse } from '@product-scan/shared';
import { db } from './database.ts';

interface MetaValues {
  /** The highest product version this phone has received. */
  syncCursor: number;
  lastSyncedAt: string;
  accessKey: string;
  exchangeRate: ExchangeRateResponse;
  installNoticeDismissed: boolean;
  /** Where a product went when the server merged it with another one. */
  [mergedId: `merged:${string}`]: string;
}

export const mergedIdKey = (id: string) => `merged:${id}` as const;

export async function getMeta<K extends keyof MetaValues>(
  key: K,
): Promise<MetaValues[K] | undefined> {
  const entry = await db.meta.get(key);
  // Only `setMeta` writes this table, with the type that belongs to each key.
  return entry?.value as MetaValues[K] | undefined;
}

export async function setMeta<K extends keyof MetaValues>(
  key: K,
  value: MetaValues[K],
): Promise<void> {
  await db.meta.put({ key, value });
}

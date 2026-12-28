import {
  MAX_SYNC_CHANGES,
  type Product,
  type SyncResponse,
  type SyncResult,
} from '@product-scan/shared';
import { liveQuery } from 'dexie';
import { toSearchText } from '../shared/search-text.ts';
import { db, type LocalProduct } from './database.ts';
import { getMeta, mergedIdKey, setMeta } from './meta-repository.ts';

export interface PendingSync {
  cursor: number;
  changes: LocalProduct[];
}

export interface SyncSummary {
  pendingCount: number;
  conflicts: LocalProduct[];
  lastSyncedAt: string | undefined;
}

/** What has to be sent now. A full batch means that there may be more. */
export function readPendingSync(): Promise<PendingSync> {
  return db.transaction('r', db.products, db.meta, async () => ({
    cursor: (await getMeta('syncCursor')) ?? 0,
    changes: await pendingProducts().limit(MAX_SYNC_CHANGES).toArray(),
  }));
}

/** Saves the answer and its cursor together: either all of it counts or none does. */
export function applySyncResponse(
  sentChanges: readonly LocalProduct[],
  response: SyncResponse,
): Promise<void> {
  const sentById = new Map(sentChanges.map((change) => [change.id, change]));

  return db.transaction('rw', db.products, db.meta, async () => {
    for (const result of response.results) {
      const sent = sentById.get(result.id);
      if (sent !== undefined) await applyResult(result, sent);
    }
    for (const product of response.products) await saveFromServer(product);
    await setMeta('syncCursor', response.nextCursor);
    await setMeta('lastSyncedAt', new Date().toISOString());
  });
}

export async function readSyncSummary(): Promise<SyncSummary> {
  const conflicts = await db.products.where('syncStatus').equals('conflict').toArray();
  return {
    pendingCount: await pendingProducts().count(),
    conflicts: conflicts.filter((product) => product.deletedAt === null),
    lastSyncedAt: await getMeta('lastSyncedAt'),
  };
}

/** Calls back whenever there is something new to send. Returns a function that stops it. */
export function watchPendingChanges(onChange: () => void): () => void {
  let previous: string | undefined;
  const subscription = liveQuery(() => pendingProducts().toArray()).subscribe((products) => {
    const current = products.map(({ id, updatedAt }) => `${id} ${updatedAt}`).join();
    const isNew = previous !== undefined && current !== previous && products.length > 0;
    previous = current;
    if (isNew) onChange();
  });
  return () => {
    subscription.unsubscribe();
  };
}

const pendingProducts = () => db.products.where('syncStatus').equals('pending');

const toLocal = (product: Product): LocalProduct => ({
  ...product,
  syncStatus: 'synced',
  searchName: toSearchText(product.name),
});

async function applyResult({ status, product }: SyncResult, sent: LocalProduct): Promise<void> {
  const current = await db.products.get(sent.id);
  if (current === undefined) return;

  // Every edit moves `updatedAt`, so a different date means it changed while it was being sent.
  const wasEdited = current.updatedAt !== sent.updatedAt;

  switch (status) {
    case 'applied':
    case 'stale':
      if (!wasEdited) await db.products.put(toLocal(product));
      return;
    case 'conflict':
      if (!wasEdited) await db.products.update(sent.id, { syncStatus: 'conflict' });
      return;
    case 'merged':
      await replaceMerged(current, product, wasEdited);
  }
}

async function replaceMerged(
  current: LocalProduct,
  definitive: Product,
  wasEdited: boolean,
): Promise<void> {
  await db.products.delete(current.id);
  await setMeta(mergedIdKey(current.id), definitive.id);
  if (!wasEdited) {
    await saveFromServer(definitive);
    return;
  }

  const other = await db.products.get(definitive.id);
  if (other?.syncStatus === 'pending' && other.updatedAt > current.updatedAt) return;
  await db.products.put({
    ...current,
    id: definitive.id,
    createdAt: definitive.createdAt,
    version: definitive.version,
    syncStatus: 'pending',
  });
}

/** Never touches what this phone has not been able to send yet. */
async function saveFromServer(product: Product): Promise<void> {
  const current = await db.products.get(product.id);
  const canReplace =
    current === undefined ||
    (current.syncStatus === 'synced' && current.version <= product.version);
  if (canReplace) await db.products.put(toLocal(product));
}

import type { SyncRequest, SyncResponse, SyncResult } from '@product-scan/shared';
import type { Database } from '../../db/client.ts';
import { createProductRepository } from '../products/product-repository.ts';
import { createProductService } from '../products/product-service.ts';

export interface SyncService {
  sync: (request: SyncRequest) => Promise<SyncResponse>;
}

export function createSyncService(db: Database): SyncService {
  return {
    sync: ({ cursor, changes }) =>
      // The default isolation level matters: each query must see what was committed while this
      // transaction waited for the lock.
      db.transaction(async (transaction) => {
        const repository = createProductRepository(transaction);
        const service = createProductService(repository);
        const results: SyncResult[] = [];

        if (changes.length > 0) {
          await repository.lockWrites();
          const now = new Date().toISOString();
          // Oldest first, so that a barcode is freed before another product takes it.
          const ordered = changes.toSorted((a, b) => a.updatedAt.localeCompare(b.updatedAt));
          for (const change of ordered) results.push(await service.applyChange(change, now));
        }

        const products = await repository.listChangedSince(cursor);
        return { results, products, nextCursor: products.at(-1)?.version ?? cursor };
      }),
  };
}

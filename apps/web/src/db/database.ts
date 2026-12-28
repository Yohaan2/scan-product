import type { Product } from '@product-scan/shared';
import { Dexie, type EntityTable } from 'dexie';

export type LocalSyncStatus = 'synced' | 'pending' | 'conflict';

export interface LocalProduct extends Product {
  syncStatus: LocalSyncStatus;
  /** The name as `toSearchText` leaves it. */
  searchName: string;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}

export const db = new Dexie('product-scan') as Dexie & {
  products: EntityTable<LocalProduct, 'id'>;
  meta: EntityTable<MetaEntry, 'key'>;
};

// Published versions are never edited: a schema change adds a new version with its upgrade.
db.version(1).stores({
  products: 'id, barcode, syncStatus, searchName',
  meta: 'key',
});

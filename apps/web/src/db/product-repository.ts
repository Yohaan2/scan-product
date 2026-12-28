import type { ProductInput } from '@product-scan/shared';
import { toSearchText } from '../shared/search-text.ts';
import { db, type LocalProduct } from './database.ts';
import { getMeta, mergedIdKey } from './meta-repository.ts';

export type SaveResult =
  | { status: 'saved'; product: LocalProduct }
  /** Another active product already has that barcode. */
  | { status: 'duplicate'; product: LocalProduct }
  /** The product was deleted while it was being edited. */
  | { status: 'missing' };

export interface ProductFilter {
  search?: string;
  onlyWithoutBarcode?: boolean;
}

const isActive = (product: LocalProduct): boolean => product.deletedAt === null;

/** A product in conflict has a code that belongs to another one, which is the one to find. */
const ownsBarcode = (product: LocalProduct): boolean =>
  isActive(product) && product.syncStatus !== 'conflict';

/** Also finds a product that got another id when it was merged with the one on the server. */
export async function getProduct(id: string): Promise<LocalProduct | undefined> {
  const product = await db.products.get((await getMeta(mergedIdKey(id))) ?? id);
  return product !== undefined && isActive(product) ? product : undefined;
}

/** Expects a barcode that is already normalized. */
export function findProductByBarcode(barcode: string): Promise<LocalProduct | undefined> {
  return db.products.where('barcode').equals(barcode).filter(ownsBarcode).first();
}

/** Active products in alphabetical order. Every word of the search must match. */
export function listProducts(filter: ProductFilter = {}): Promise<LocalProduct[]> {
  const words = toSearchText(filter.search ?? '').split(' ');
  return db.products
    .orderBy('searchName')
    .filter(
      (product) =>
        isActive(product) &&
        (filter.onlyWithoutBarcode !== true || product.barcode === null) &&
        words.every(
          (word) =>
            product.searchName.includes(word) ||
            (product.barcode?.toLowerCase().includes(word) ?? false),
        ),
    )
    .toArray();
}

export async function hasSameNameWithoutBarcode(name: string, exceptId?: string): Promise<boolean> {
  const count = await db.products
    .where('searchName')
    .equals(toSearchText(name))
    .filter((product) => isActive(product) && product.barcode === null && product.id !== exceptId)
    .count();
  return count > 0;
}

export function createProduct(input: ProductInput): Promise<SaveResult> {
  return db.transaction('rw', db.products, async () => {
    const duplicate = await findDuplicate(input.barcode);
    if (duplicate !== undefined) return { status: 'duplicate', product: duplicate };

    const now = new Date().toISOString();
    const product: LocalProduct = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      version: 0,
      syncStatus: 'pending',
      searchName: toSearchText(input.name),
    };
    await db.products.add(product);
    return { status: 'saved', product };
  });
}

export function updateProduct(id: string, input: ProductInput): Promise<SaveResult> {
  return db.transaction('rw', db.products, db.meta, async () => {
    const current = await getProduct(id);
    if (current === undefined) return { status: 'missing' };

    const duplicate = await findDuplicate(input.barcode, current.id);
    if (duplicate !== undefined) return { status: 'duplicate', product: duplicate };

    const product: LocalProduct = {
      ...current,
      ...input,
      updatedAt: nextUpdatedAt(current),
      syncStatus: 'pending',
      searchName: toSearchText(input.name),
    };
    await db.products.put(product);
    return { status: 'saved', product };
  });
}

/** Keeps the row marked as deleted, so that the deletion reaches the other phones. */
export function deleteProduct(id: string): Promise<void> {
  return db.transaction('rw', db.products, db.meta, async () => {
    const current = await getProduct(id);
    if (current === undefined) return;

    const updatedAt = nextUpdatedAt(current);
    await db.products.put({ ...current, updatedAt, deletedAt: updatedAt, syncStatus: 'pending' });
  });
}

async function findDuplicate(
  barcode: string | null,
  exceptId?: string,
): Promise<LocalProduct | undefined> {
  if (barcode === null) return undefined;
  return db.products
    .where('barcode')
    .equals(barcode)
    .filter((product) => ownsBarcode(product) && product.id !== exceptId)
    .first();
}

/**
 * The last write wins, so an edit must always be later than the version it was based on,
 * even when this phone's clock is behind.
 */
function nextUpdatedAt(current: LocalProduct): string {
  return new Date(Math.max(Date.now(), Date.parse(current.updatedAt) + 1)).toISOString();
}

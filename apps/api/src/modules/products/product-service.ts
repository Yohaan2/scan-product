import type { Product, SyncResult } from '@product-scan/shared';
import type { ProductRepository } from './product-repository.ts';

/** Decides what happens to each change that a phone sends. The last write wins. */
export function createProductService(repository: ProductRepository) {
  async function applyChange(change: Product, now: string): Promise<SyncResult> {
    const incoming = limitDates(change, now);
    const existing = await repository.findById(change.id);
    const barcodeOwner = await findBarcodeOwner(incoming);

    if (existing === undefined) {
      if (barcodeOwner === undefined) {
        return { id: change.id, status: 'applied', product: await repository.save(incoming) };
      }
      // Two phones registered the same barcode while offline: the first id to arrive stays.
      const merged = { ...incoming, id: barcodeOwner.id, createdAt: barcodeOwner.createdAt };
      const isNewer =
        merged.updatedAt > barcodeOwner.updatedAt && !isRepeated(barcodeOwner, merged, change);
      return {
        id: change.id,
        status: 'merged',
        product: isNewer ? await repository.save(merged) : barcodeOwner,
      };
    }

    if (isRepeated(existing, incoming, change)) {
      return { id: change.id, status: 'applied', product: existing };
    }
    if (incoming.updatedAt <= existing.updatedAt) {
      return { id: change.id, status: 'stale', product: existing };
    }
    if (barcodeOwner !== undefined && barcodeOwner.id !== existing.id) {
      return { id: change.id, status: 'conflict', product: existing };
    }
    const product = await repository.save({ ...incoming, createdAt: existing.createdAt });
    return { id: change.id, status: 'applied', product };
  }

  /** Only a change that leaves the product active can take a barcode. */
  async function findBarcodeOwner({ barcode, deletedAt }: Product): Promise<Product | undefined> {
    return barcode === null || deletedAt !== null
      ? undefined
      : repository.findActiveByBarcode(barcode);
  }

  return { applyChange };
}

/** A phone with a fast clock must not win over edits that have not happened yet. */
function limitDates(product: Product, now: string): Product {
  const limit = (date: string): string => (date > now ? now : date);
  return {
    ...product,
    createdAt: limit(product.createdAt),
    updatedAt: limit(product.updatedAt),
    deletedAt: product.deletedAt === null ? null : limit(product.deletedAt),
  };
}

/**
 * True when this change was already saved and the phone sends it again because it never got the
 * response. A limited date is different on each attempt, so in that case only the content counts.
 */
function isRepeated(saved: Product, incoming: Product, original: Product): boolean {
  const wasLimited = incoming.updatedAt !== original.updatedAt;
  return (
    (wasLimited || incoming.updatedAt === saved.updatedAt) &&
    incoming.barcode === saved.barcode &&
    incoming.name === saved.name &&
    incoming.description === saved.description &&
    incoming.priceCents === saved.priceCents &&
    incoming.unit === saved.unit &&
    (incoming.deletedAt === null) === (saved.deletedAt === null)
  );
}

import { useLiveQuery } from 'dexie-react-hooks';
import type { LocalProduct } from '../../db/database.ts';
import {
  findProductByBarcode,
  getProduct,
  hasSameNameWithoutBarcode,
  listProducts,
  type ProductFilter,
} from '../../db/product-repository.ts';

export type ProductLookup =
  { status: 'loading' } | { status: 'missing' } | { status: 'found'; product: LocalProduct };

export function useProduct(id: string): ProductLookup {
  return useLiveQuery<ProductLookup, ProductLookup>(
    async () => {
      const product = await getProduct(id);
      return product === undefined ? { status: 'missing' } : { status: 'found', product };
    },
    [id],
    { status: 'loading' },
  );
}

/** Undefined while loading. */
export function useProductList({
  search = '',
  onlyWithoutBarcode = false,
}: ProductFilter): LocalProduct[] | undefined {
  return useLiveQuery(
    () => listProducts({ search, onlyWithoutBarcode }),
    [search, onlyWithoutBarcode],
  );
}

export function useRepeatedName(name: string, exceptId: string | undefined): boolean {
  return useLiveQuery(
    async () => name.trim() !== '' && (await hasSameNameWithoutBarcode(name, exceptId)),
    [name, exceptId],
    false,
  );
}

/** The product that has the barcode another one wanted. Undefined when it is not known. */
export function useBarcodeOwner(barcode: string | null): LocalProduct | undefined {
  return useLiveQuery(
    () => (barcode === null ? undefined : findProductByBarcode(barcode)),
    [barcode],
  );
}

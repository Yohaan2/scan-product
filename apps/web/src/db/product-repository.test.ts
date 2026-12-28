import type { ProductInput } from '@product-scan/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, type LocalProduct } from './database.ts';
import {
  createProduct,
  deleteProduct,
  findProductByBarcode,
  getProduct,
  hasSameNameWithoutBarcode,
  listProducts,
  updateProduct,
} from './product-repository.ts';

const BARCODE = '7501234567893';

const input = (changes: Partial<ProductInput> = {}): ProductInput => ({
  barcode: null,
  name: 'Tomate',
  description: null,
  priceCents: 8500,
  unit: 'kg',
  ...changes,
});

async function create(changes: Partial<ProductInput> = {}): Promise<LocalProduct> {
  const result = await createProduct(input(changes));
  if (result.status !== 'saved') throw new Error(`Unexpected status ${result.status}`);
  return result.product;
}

const names = (products: LocalProduct[]): string[] => products.map((product) => product.name);

beforeEach(async () => {
  await db.products.clear();
});

describe('createProduct', () => {
  it('stores the product as pending and finds it by barcode', async () => {
    const product = await create({ barcode: BARCODE, name: 'Café Molido' });
    expect(product).toMatchObject({
      syncStatus: 'pending',
      searchName: 'cafe molido',
      version: 0,
      deletedAt: null,
    });
    expect(await findProductByBarcode(BARCODE)).toEqual(product);
  });

  it('rejects a barcode in use, even when both saves happen at once', async () => {
    const results = await Promise.all([
      createProduct(input({ barcode: BARCODE })),
      createProduct(input({ barcode: BARCODE })),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(['duplicate', 'saved']);
    expect(await db.products.count()).toBe(1);
  });

  it('allows several products without barcode', async () => {
    await create();
    await create();
    expect(await listProducts()).toHaveLength(2);
  });
});

describe('updateProduct', () => {
  it('saves the changes and marks the product as pending again', async () => {
    const { id } = await create();
    await db.products.update(id, { syncStatus: 'synced' });
    await updateProduct(id, input({ name: 'Ají dulce', priceCents: 100 }));
    expect(await getProduct(id)).toMatchObject({
      name: 'Ají dulce',
      searchName: 'aji dulce',
      priceCents: 100,
      syncStatus: 'pending',
    });
  });

  it('is always later than the version it edits, even with a slow clock', async () => {
    const { id } = await create();
    await db.products.update(id, { updatedAt: '2999-01-01T00:00:00.000Z' });
    await updateProduct(id, input({ priceCents: 1 }));
    expect((await getProduct(id))?.updatedAt).toBe('2999-01-01T00:00:00.001Z');
  });

  it('keeps its own barcode but rejects one that belongs to another product', async () => {
    const first = await create({ barcode: BARCODE });
    const second = await create();
    expect((await updateProduct(first.id, input({ barcode: BARCODE }))).status).toBe('saved');
    expect(await updateProduct(second.id, input({ barcode: BARCODE }))).toMatchObject({
      status: 'duplicate',
      product: { id: first.id },
    });
  });

  it('reports a product that was deleted in the meantime', async () => {
    const { id } = await create();
    await deleteProduct(id);
    expect(await updateProduct(id, input())).toEqual({ status: 'missing' });
  });
});

describe('deleteProduct', () => {
  it('hides the product, keeps the row for synchronization and frees the barcode', async () => {
    const { id } = await create({ barcode: BARCODE });
    await db.products.update(id, { syncStatus: 'synced' });
    await deleteProduct(id);

    expect(await getProduct(id)).toBeUndefined();
    expect(await findProductByBarcode(BARCODE)).toBeUndefined();
    expect(await listProducts()).toEqual([]);

    const row = await db.products.get(id);
    expect(row?.syncStatus).toBe('pending');
    expect(row?.deletedAt).toBe(row?.updatedAt);

    await create({ barcode: BARCODE });
  });
});

describe('listProducts', () => {
  beforeEach(async () => {
    await create({ name: 'Tomate' });
    await create({ name: 'Ñame' });
    await create({ name: 'Harina de Maíz', barcode: BARCODE });
    await create({ name: 'ají dulce' });
  });

  it('sorts alphabetically, ignoring case and accents', async () => {
    expect(names(await listProducts())).toEqual(['ají dulce', 'Harina de Maíz', 'Ñame', 'Tomate']);
  });

  it.each([
    ['AJI', ['ají dulce']],
    ['maiz harina', ['Harina de Maíz']],
    ['  tomate ', ['Tomate']],
    ['450123', []],
    ['0123456', ['Harina de Maíz']],
  ])('searches %j by name or barcode', async (search, expected) => {
    expect(names(await listProducts({ search }))).toEqual(expected);
  });

  it('filters products without barcode', async () => {
    const products = await listProducts({ onlyWithoutBarcode: true });
    expect(names(products)).toEqual(['ají dulce', 'Ñame', 'Tomate']);
  });
});

describe('hasSameNameWithoutBarcode', () => {
  it('ignores case, accents, the product itself and products with barcode', async () => {
    const { id } = await create({ name: 'Ají' });
    await create({ name: 'Harina', barcode: BARCODE });
    expect(await hasSameNameWithoutBarcode(' AJI ')).toBe(true);
    expect(await hasSameNameWithoutBarcode('aji', id)).toBe(false);
    expect(await hasSameNameWithoutBarcode('harina')).toBe(false);
  });
});

describe('failures', () => {
  it('stores nothing when the write fails', async () => {
    const add = vi.spyOn(db.products, 'add').mockRejectedValueOnce(new Error('disk full'));
    await expect(createProduct(input())).rejects.toThrow('disk full');
    add.mockRestore();
    expect(await db.products.count()).toBe(0);
  });
});

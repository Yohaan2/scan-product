import {
  productSchema,
  type Product,
  type SyncResponse,
  type SyncResult,
} from '@product-scan/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, type LocalProduct, type LocalSyncStatus } from './database.ts';
import { getMeta } from './meta-repository.ts';
import {
  createProduct,
  deleteProduct,
  findProductByBarcode,
  getProduct,
  listProducts,
  updateProduct,
} from './product-repository.ts';
import { applySyncResponse, readPendingSync, readSyncSummary } from './sync-repository.ts';

const BARCODE = '7501234567893';
const SERVER_ID = '3f0c8a52-6c1e-4b8e-9d53-0a4f2b7c1d11';

const input = {
  barcode: BARCODE,
  name: 'Harina',
  description: null,
  priceCents: 8500,
  unit: 'unit',
} as const;

async function create(syncStatus: LocalSyncStatus = 'pending'): Promise<LocalProduct> {
  const result = await createProduct(input);
  if (result.status !== 'saved') throw new Error('Expected a saved product');
  await db.products.update(result.product.id, { syncStatus });
  return { ...result.product, syncStatus };
}

/** What the server answers, as it would travel: without the fields of the phone. */
function fromServer(product: LocalProduct, changes: Partial<Product> = {}): Product {
  return { ...productSchema.parse(product), version: 5, ...changes };
}

const respond = (
  results: SyncResult[] = [],
  products: Product[] = [],
  nextCursor = 5,
): SyncResponse => ({ results, products, nextCursor });

const edit = (id: string, name: string) => updateProduct(id, { ...input, name });

beforeEach(async () => {
  await db.products.clear();
  await db.meta.clear();
});

describe('readPendingSync', () => {
  it('sends pending products, deleted ones included, and nothing else', async () => {
    const synced = await create('synced');
    expect(await readPendingSync()).toEqual({ cursor: 0, changes: [] });
    await deleteProduct(synced.id);
    const { changes } = await readPendingSync();
    expect(changes).toMatchObject([{ id: synced.id, deletedAt: expect.any(String) as string }]);
  });
});

describe.each(['applied', 'stale'] as const)('%s', (status) => {
  it('takes the row of the server', async () => {
    const sent = await create();
    const product = fromServer(sent, { name: 'Ñame' });
    await applySyncResponse([sent], respond([{ id: sent.id, status, product }]));
    expect(await getProduct(sent.id)).toEqual({
      ...product,
      syncStatus: 'synced',
      searchName: 'name',
    });
  });

  it('keeps an edit made while the request was in flight', async () => {
    const sent = await create();
    await edit(sent.id, 'Editada');
    const product = fromServer(sent);
    await applySyncResponse([sent], respond([{ id: sent.id, status, product }], [product]));
    expect(await getProduct(sent.id)).toMatchObject({ name: 'Editada', syncStatus: 'pending' });
  });
});

describe('merged', () => {
  const merge = (sent: LocalProduct) => {
    const product = fromServer(sent, { id: SERVER_ID, name: 'Definitiva' });
    return applySyncResponse(
      [sent],
      respond([{ id: sent.id, status: 'merged', product }], [product]),
    );
  };

  it('replaces the local id, and the old one still leads to the product', async () => {
    const sent = await create();
    await merge(sent);
    expect(await listProducts()).toMatchObject([{ id: SERVER_ID, syncStatus: 'synced' }]);
    expect(await getProduct(sent.id)).toMatchObject({ id: SERVER_ID, name: 'Definitiva' });
  });

  it('moves a later edit to the definitive id', async () => {
    const sent = await create();
    await edit(sent.id, 'Editada');
    await merge(sent);
    expect(await listProducts()).toMatchObject([
      { id: SERVER_ID, name: 'Editada', syncStatus: 'pending' },
    ]);
  });

  it('saves on the definitive product a form that was open with the old id', async () => {
    const sent = await create();
    await merge(sent);
    expect((await edit(sent.id, 'Desde el formulario')).status).toBe('saved');
    expect(await listProducts()).toMatchObject([
      { id: SERVER_ID, name: 'Desde el formulario', syncStatus: 'pending' },
    ]);
  });
});

describe('conflict', () => {
  it('keeps what was typed, reports it and lets it be corrected', async () => {
    const owner = { ...(await create('synced')), id: SERVER_ID };
    await db.products.clear();
    const sent = await create();
    await applySyncResponse(
      [sent],
      respond(
        [{ id: sent.id, status: 'conflict', product: fromServer(sent, { barcode: null }) }],
        [fromServer(owner), fromServer(sent, { barcode: null })],
      ),
    );

    expect(await getProduct(sent.id)).toMatchObject({ barcode: BARCODE, syncStatus: 'conflict' });
    expect((await readSyncSummary()).conflicts).toHaveLength(1);
    expect((await findProductByBarcode(BARCODE))?.id).toBe(SERVER_ID);
    expect((await edit(sent.id, 'Igual')).status).toBe('duplicate');

    await updateProduct(sent.id, { ...input, barcode: null });
    expect(await getProduct(sent.id)).toMatchObject({ barcode: null, syncStatus: 'pending' });
  });

  it('does not mark an edit made while the request was in flight', async () => {
    const sent = await create();
    await edit(sent.id, 'Editada');
    await applySyncResponse(
      [sent],
      respond([{ id: sent.id, status: 'conflict', product: fromServer(sent) }]),
    );
    expect(await getProduct(sent.id)).toMatchObject({ syncStatus: 'pending' });
  });
});

describe('products from other phones', () => {
  it('adds, updates and deletes them', async () => {
    const local = await create('synced');
    await applySyncResponse([], respond([], [fromServer(local, { name: 'Nueva' })]));
    expect(await getProduct(local.id)).toMatchObject({ name: 'Nueva', searchName: 'nueva' });
    const deletedAt = new Date().toISOString();
    await applySyncResponse([], respond([], [fromServer(local, { version: 6, deletedAt })]));
    expect(await listProducts()).toEqual([]);
  });

  it.each(['pending', 'conflict'] as const)('never overwrites a %s product', async (status) => {
    const local = await create(status);
    await applySyncResponse([], respond([], [fromServer(local, { name: 'Del servidor' })]));
    expect(await getProduct(local.id)).toEqual(local);
  });

  it('ignores a version older than the one it has', async () => {
    const local = await create('synced');
    await applySyncResponse([], respond([], [fromServer(local, { name: 'v5' })]));
    await applySyncResponse([], respond([], [fromServer(local, { name: 'v4', version: 4 })]));
    expect(await getProduct(local.id)).toMatchObject({ name: 'v5' });
  });
});

describe('cursor', () => {
  it('is saved with the products', async () => {
    await applySyncResponse([], respond([], [], 42));
    expect((await readPendingSync()).cursor).toBe(42);
    expect((await readSyncSummary()).lastSyncedAt).toBeDefined();
  });

  it('does not move when saving the products fails', async () => {
    const broken = { id: null } as unknown as Product;
    const local = await create('synced');
    const response = respond([], [fromServer(local, { name: 'A medias' }), broken]);
    await expect(applySyncResponse([], response)).rejects.toThrow();
    expect(await getMeta('syncCursor')).toBeUndefined();
    expect(await getProduct(local.id)).toEqual(local);
  });
});

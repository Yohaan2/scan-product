import type { Product, SyncResult } from '@product-scan/shared';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase, createPool } from '../src/db/client.ts';
import { createProductRepository } from '../src/modules/products/product-repository.ts';
import { TEST_DATABASE_URL } from './database-url.ts';
import { buildApp, buildProduct, minutesFromNow, sync } from './helpers.ts';

const BARCODE = '7501234567893';
const OTHER_BARCODE = '0036000291452';

const pool = createPool(TEST_DATABASE_URL);
const app = buildApp(pool);

beforeEach(async () => {
  await pool.query('truncate products');
});

afterAll(async () => {
  await pool.end();
});

async function syncOne(change: Product): Promise<SyncResult> {
  const { results } = await sync(app, [change]);
  const [result] = results;
  if (result === undefined) throw new Error('Expected a result');
  return result;
}

/**
 * Saves a product but leaves its transaction open while `meanwhile` runs, and commits afterwards.
 * It reproduces on purpose the moment that simultaneous requests only hit by chance.
 */
async function saveSlowly(product: Product, meanwhile: () => Promise<void>): Promise<void> {
  await createDatabase(pool).transaction(async (transaction) => {
    const repository = createProductRepository(transaction);
    await repository.lockWrites();
    await repository.save(product);
    await meanwhile();
  });
}

/** Enough for a request to finish, if nothing makes it wait. */
const giveTime = () => new Promise((resolve) => setTimeout(resolve, 300));

describe('applied', () => {
  it('saves a new product exactly as it was sent and gives it a version', async () => {
    const product = buildProduct({ barcode: BARCODE, description: 'Maduro' });
    const result = await syncOne(product);
    expect(result).toMatchObject({ id: product.id, status: 'applied' });
    expect(result.product.version).toBeGreaterThan(0);
    expect({ ...result.product, version: 0 }).toEqual(product);
  });

  it('delivers it to another phone once', async () => {
    const { product } = await syncOne(buildProduct());
    const first = await sync(app);
    expect(first).toEqual({ results: [], products: [product], nextCursor: product.version });
    expect(await sync(app, [], first.nextCursor)).toEqual({
      results: [],
      products: [],
      nextCursor: first.nextCursor,
    });
  });

  it('saves a newer edit with a higher version and keeps the creation date', async () => {
    const { product } = await syncOne(buildProduct());
    const edit = {
      ...product,
      priceCents: 9900,
      createdAt: minutesFromNow(-5),
      updatedAt: minutesFromNow(-10),
    };
    const result = await syncOne(edit);
    expect(result.status).toBe('applied');
    expect(result.product).toMatchObject({ priceCents: 9900, createdAt: product.createdAt });
    expect(result.product.version).toBeGreaterThan(product.version);
  });

  it('limits dates from the future to the time of the server', async () => {
    const future = minutesFromNow(60);
    const before = new Date().toISOString();
    const { product } = await syncOne(buildProduct({ createdAt: future, updatedAt: future }));
    expect(product.updatedAt >= before).toBe(true);
    expect(product.updatedAt <= new Date().toISOString()).toBe(true);
    expect(product.createdAt).toBe(product.updatedAt);
  });
});

describe('stale', () => {
  it('keeps the newer version of the server', async () => {
    const { product } = await syncOne(buildProduct({ updatedAt: minutesFromNow(-10) }));
    const old = { ...product, name: 'Viejo', updatedAt: minutesFromNow(-20) };
    expect(await syncOne(old)).toEqual({ id: product.id, status: 'stale', product });
  });

  it('lets the server win when the dates are equal', async () => {
    const { product } = await syncOne(buildProduct());
    const result = await syncOne({ ...product, name: 'Otro' });
    expect(result).toEqual({ id: product.id, status: 'stale', product });
  });

  it('does not revive a product that was deleted later', async () => {
    const product = buildProduct({ updatedAt: minutesFromNow(-30) });
    await syncOne(product);
    const deletedAt = minutesFromNow(-10);
    await syncOne({ ...product, updatedAt: deletedAt, deletedAt });
    const result = await syncOne({ ...product, name: 'Edición', updatedAt: minutesFromNow(-20) });
    expect(result).toMatchObject({ status: 'stale', product: { deletedAt } });
  });
});

describe('merged', () => {
  const buildFirst = () =>
    buildProduct({ barcode: BARCODE, name: 'A', updatedAt: minutesFromNow(-20) });

  it('keeps the first id and takes the data of the newer registration', async () => {
    const { product } = await syncOne(buildFirst());
    const second = buildProduct({ barcode: BARCODE, name: 'B', updatedAt: minutesFromNow(-10) });
    const result = await syncOne(second);
    expect(result).toMatchObject({
      id: second.id,
      status: 'merged',
      product: { id: product.id, name: 'B', createdAt: product.createdAt },
    });
    expect((await sync(app)).products).toEqual([result.product]);
  });

  it('keeps the data of the server when the new registration is older', async () => {
    const { product } = await syncOne(buildFirst());
    const second = buildProduct({ barcode: BARCODE, name: 'B', updatedAt: minutesFromNow(-30) });
    expect(await syncOne(second)).toEqual({ id: second.id, status: 'merged', product });
  });

  it('leaves one product when both phones register the code at the same time', async () => {
    const first = buildProduct({ barcode: BARCODE });
    const second = buildProduct({ barcode: BARCODE });
    let secondResult: Promise<SyncResult> | undefined;
    await saveSlowly(first, async () => {
      secondResult = syncOne(second);
      // Observed below; this only avoids an unhandled rejection in the meantime.
      secondResult.catch(() => undefined);
      await giveTime();
    });
    expect(await secondResult).toMatchObject({ status: 'merged', product: { id: first.id } });
    expect((await sync(app)).products).toHaveLength(1);
  });

  it('treats a UPC-A with 12 and 13 digits as the same code', async () => {
    const { product } = await syncOne(buildProduct({ barcode: OTHER_BARCODE }));
    const result = await syncOne(buildProduct({ barcode: '036000291452' }));
    expect(result).toMatchObject({ status: 'merged', product: { id: product.id } });
  });

  it('never merges products without barcode', async () => {
    const { results } = await sync(app, [buildProduct(), buildProduct()]);
    expect(results.map(({ status }) => status)).toEqual(['applied', 'applied']);
  });
});

describe('conflict', () => {
  it('does not save an edit that takes the code of another product', async () => {
    const { product } = await syncOne(buildProduct({ barcode: BARCODE }));
    await syncOne(buildProduct({ barcode: OTHER_BARCODE }));
    const edit = { ...product, barcode: OTHER_BARCODE, updatedAt: minutesFromNow(-1) };
    expect(await syncOne(edit)).toEqual({ id: product.id, status: 'conflict', product });
  });

  it('does not stop the other changes of the same request', async () => {
    const { product } = await syncOne(buildProduct({ barcode: BARCODE }));
    await syncOne(buildProduct({ barcode: OTHER_BARCODE }));
    const edit = { ...product, barcode: OTHER_BARCODE, updatedAt: minutesFromNow(-2) };
    const { results } = await sync(app, [edit, buildProduct({ updatedAt: minutesFromNow(-1) })]);
    expect(results.map(({ status }) => status)).toEqual(['conflict', 'applied']);
  });
});

describe('deletion', () => {
  it('reaches the other phones and frees the barcode', async () => {
    const { product } = await syncOne(buildProduct({ barcode: BARCODE }));
    const deletedAt = minutesFromNow(-1);
    await syncOne({ ...product, updatedAt: deletedAt, deletedAt });

    const { products } = await sync(app, [], product.version);
    expect(products).toMatchObject([{ id: product.id, deletedAt }]);
    expect((await syncOne(buildProduct({ barcode: BARCODE }))).status).toBe('applied');
  });

  it('frees the barcode before another product of the same request takes it', async () => {
    const { product } = await syncOne(buildProduct({ barcode: BARCODE }));
    const deletedAt = minutesFromNow(-10);
    const replacement = buildProduct({ barcode: BARCODE, updatedAt: minutesFromNow(-5) });
    const { results } = await sync(app, [
      replacement,
      { ...product, updatedAt: deletedAt, deletedAt },
    ]);
    expect(results.map(({ status }) => status)).toEqual(['applied', 'applied']);
  });
});

describe('idempotency', () => {
  const cases: [string, () => Promise<Product>][] = [
    ['a new product', () => Promise.resolve(buildProduct({ barcode: BARCODE }))],
    [
      'an edit',
      async () => {
        const { product } = await syncOne(buildProduct());
        return { ...product, name: 'Editado', updatedAt: minutesFromNow(-1) };
      },
    ],
    [
      'a deletion',
      async () => {
        const { product } = await syncOne(buildProduct());
        const deletedAt = minutesFromNow(-1);
        return { ...product, updatedAt: deletedAt, deletedAt };
      },
    ],
    [
      'a merge',
      async () => {
        await syncOne(buildProduct({ barcode: BARCODE }));
        return buildProduct({ barcode: BARCODE, name: 'B', updatedAt: minutesFromNow(-1) });
      },
    ],
    [
      'a date from the future',
      () => Promise.resolve(buildProduct({ updatedAt: minutesFromNow(60) })),
    ],
    [
      'a merge with a date from the future',
      async () => {
        await syncOne(buildProduct({ barcode: BARCODE }));
        return buildProduct({ barcode: BARCODE, name: 'B', updatedAt: minutesFromNow(60) });
      },
    ],
  ];

  it.each(cases)('gives the same answer when %s is sent again', async (_case, prepare) => {
    const change = await prepare();
    const first = await sync(app, [change]);
    // So that a limited date would be different the second time.
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(await sync(app, [change])).toEqual(first);
  });
});

describe('concurrent writes', () => {
  it('does not let a later version be seen before an earlier one', async () => {
    const slow = buildProduct({ name: 'Lento' });
    const fast = buildProduct({ name: 'Rápido' });
    let fastResult: Promise<SyncResult> | undefined;
    let seenMeanwhile: Product[] = [];
    let cursor = 0;

    await saveSlowly(slow, async () => {
      fastResult = syncOne(fast);
      await giveTime();
      ({ products: seenMeanwhile, nextCursor: cursor } = await sync(app));
    });
    await fastResult;

    const { products: seenLater } = await sync(app, [], cursor);
    expect([...seenMeanwhile, ...seenLater].map(({ id }) => id)).toEqual([slow.id, fast.id]);
  });

  it('never hides a change from a phone that is reading meanwhile', async () => {
    const changes = Array.from({ length: 30 }, (_, index) =>
      buildProduct({ name: `Producto ${String(index)}` }),
    );
    const seen = new Set<string>();
    let cursor = 0;
    let isWriting = true;

    async function read(): Promise<void> {
      const response = await sync(app, [], cursor);
      for (const { id } of response.products) seen.add(id);
      cursor = response.nextCursor;
    }
    async function keepReading(): Promise<void> {
      while (isWriting) await read();
    }

    const reader = keepReading();
    await Promise.all(changes.map((change) => sync(app, [change])));
    isWriting = false;
    await reader;
    await read();

    expect(seen.size).toBe(changes.length);
  });
});

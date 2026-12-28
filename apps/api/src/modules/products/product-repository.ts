import type { Product } from '@product-scan/shared';
import { and, asc, eq, gt, isNull, sql } from 'drizzle-orm';
import type { Database } from '../../db/client.ts';
import { products, type ProductRow } from '../../db/schema.ts';

/** Any fixed number works, as long as every writer uses the same one. */
const WRITE_LOCK_KEY = 7_202_601;

export type ProductRepository = ReturnType<typeof createProductRepository>;

export function createProductRepository(db: Database) {
  return {
    /**
     * Lets one transaction write at a time until it ends. Versions are then committed in order,
     * so a phone that has seen version 10 can never miss a version 9 that was still in progress.
     */
    async lockWrites(): Promise<void> {
      await db.execute(sql`select pg_advisory_xact_lock(${WRITE_LOCK_KEY})`);
    },

    async findById(id: string): Promise<Product | undefined> {
      const [row] = await db.select().from(products).where(eq(products.id, id));
      return row && toProduct(row);
    },

    async findActiveByBarcode(barcode: string): Promise<Product | undefined> {
      const [row] = await db
        .select()
        .from(products)
        .where(and(eq(products.barcode, barcode), isNull(products.deletedAt)));
      return row && toProduct(row);
    },

    /** Includes deleted products, so that phones can delete them too. */
    async listChangedSince(version: number): Promise<Product[]> {
      const rows = await db
        .select()
        .from(products)
        .where(gt(products.version, version))
        .orderBy(asc(products.version));
      return rows.map(toProduct);
    },

    /** Inserts or replaces the whole row, always with a new version. */
    async save(product: Product): Promise<Product> {
      const values = { ...toRow(product), version: sql`nextval('product_version_seq')` };
      const [row] = await db
        .insert(products)
        .values(values)
        .onConflictDoUpdate({ target: products.id, set: values })
        .returning();
      if (row === undefined) throw new Error('The saved product did not come back');
      return toProduct(row);
    },
  };
}

function toProduct(row: ProductRow): Product {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

function toRow(product: Product): ProductRow {
  return {
    ...product,
    createdAt: new Date(product.createdAt),
    updatedAt: new Date(product.updatedAt),
    deletedAt: product.deletedAt === null ? null : new Date(product.deletedAt),
  };
}

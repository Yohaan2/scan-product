import { PRODUCT_UNITS } from '@product-scan/shared';
import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  index,
  numeric,
  pgSequence,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const productVersionSequence = pgSequence('product_version_seq');

/** Milliseconds, like JavaScript dates, so that a timestamp comes back exactly as it was sent. */
const moment = (name: string) => timestamp(name, { withTimezone: true, precision: 3 });

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey(),
    barcode: text('barcode'),
    name: text('name').notNull(),
    description: text('description'),
    priceCents: bigint('price_cents', { mode: 'number' }).notNull(),
    unit: text('unit', { enum: PRODUCT_UNITS }).notNull().default('unit'),
    createdAt: moment('created_at').notNull(),
    updatedAt: moment('updated_at').notNull(),
    deletedAt: moment('deleted_at'),
    version: bigint('version', { mode: 'number' })
      .notNull()
      .default(sql`nextval('product_version_seq')`),
  },
  (table) => [
    uniqueIndex('products_active_barcode_key')
      .on(table.barcode)
      .where(sql`${table.barcode} is not null and ${table.deletedAt} is null`),
    index('products_version_idx').on(table.version),
    check('products_name_length', sql`char_length(${table.name}) between 1 and 120`),
    check('products_description_length', sql`char_length(${table.description}) <= 500`),
    check('products_price_not_negative', sql`${table.priceCents} >= 0`),
    check('products_unit_known', sql`${table.unit} in ('unit', 'kg', '100g')`),
  ],
);

/** Every rate obtained adds a row. The last one is the current one. */
export const exchangeRates = pgTable(
  'exchange_rates',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    vesPerUsd: numeric('ves_per_usd', { precision: 18, scale: 8 }).notNull(),
    source: text('source').notNull(),
    effectiveAt: moment('effective_at').notNull(),
    fetchedAt: moment('fetched_at').notNull(),
  },
  (table) => [check('exchange_rates_rate_positive', sql`${table.vesPerUsd} > 0`)],
);

export type ProductRow = typeof products.$inferSelect;

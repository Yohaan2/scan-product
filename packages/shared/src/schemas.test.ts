import { describe, expect, it } from 'vitest';
import { vesPerUsdSchema } from './exchange-rate.ts';
import { MAX_PRICE_CENTS } from './money.ts';
import { productSchema, type Product } from './product.ts';
import { MAX_SYNC_CHANGES, syncRequestSchema } from './sync.ts';

const product: Product = {
  id: '3f0c8a52-6c1e-4b8e-9d53-0a4f2b7c1d11',
  barcode: '7501234567893',
  name: 'Harina de maíz',
  description: 'Paquete de 1 kg',
  priceCents: 125050,
  unit: 'unit',
  createdAt: '2026-12-28T12:00:00.000Z',
  updatedAt: '2026-12-28T12:00:00.000Z',
  deletedAt: null,
  version: 0,
};

describe('productSchema', () => {
  it('accepts a complete product unchanged', () => {
    expect(productSchema.parse(product)).toEqual(product);
  });

  it('normalizes the barcode, trims text and stores an empty description as null', () => {
    const parsed = productSchema.parse({
      ...product,
      barcode: ' 036000291452 ',
      name: '  Tomate ',
      description: '   ',
    });
    expect(parsed).toMatchObject({ barcode: '0036000291452', name: 'Tomate', description: null });
  });

  it('accepts a product without barcode', () => {
    expect(productSchema.parse({ ...product, barcode: null }).barcode).toBeNull();
  });

  it.each([
    ['blank barcode', { barcode: '  ' }],
    ['numeric barcode', { barcode: 7501234567893 }],
    ['blank name', { name: '  ' }],
    ['long name', { name: 'a'.repeat(121) }],
    ['NUL in the name', { name: 'a\0b' }],
    ['long description', { description: 'a'.repeat(501) }],
    ['negative price', { priceCents: -1 }],
    ['fractional price', { priceCents: 10.5 }],
    ['price above the maximum', { priceCents: MAX_PRICE_CENTS + 1 }],
    ['unknown unit', { unit: 'lb' }],
    ['invalid id', { id: 'abc' }],
    ['timestamp without milliseconds', { updatedAt: '2026-12-28T12:00:00Z' }],
    ['timestamp with offset', { updatedAt: '2026-12-28T12:00:00.000-04:00' }],
  ])('rejects %s', (_case, change) => {
    expect(productSchema.safeParse({ ...product, ...change }).success).toBe(false);
  });
});

describe('syncRequestSchema', () => {
  it('drops local-only fields', () => {
    const local = { ...product, syncStatus: 'pending', searchName: 'harina de maiz' };
    expect(syncRequestSchema.parse({ cursor: 0, changes: [local] }).changes).toEqual([product]);
  });

  it('limits the number of changes and rejects a negative cursor', () => {
    const changes = Array.from({ length: MAX_SYNC_CHANGES + 1 }, () => product);
    expect(syncRequestSchema.safeParse({ cursor: 0, changes }).success).toBe(false);
    expect(syncRequestSchema.safeParse({ cursor: -1, changes: [] }).success).toBe(false);
  });
});

describe('vesPerUsdSchema', () => {
  it.each(['36.5', '36.50000000', '1', '0.00000001', '9999999999.99999999'])(
    'accepts %s',
    (rate) => {
      expect(vesPerUsdSchema.parse(rate)).toBe(rate);
    },
  );

  it.each(['0', '0.000', '-1', '36,5', '1e3', '', '1.123456789', '12345678901'])(
    'rejects %j',
    (rate) => {
      expect(vesPerUsdSchema.safeParse(rate).success).toBe(false);
    },
  );
});

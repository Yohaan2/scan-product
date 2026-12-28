import { z } from 'zod';
import { normalizeBarcode } from './barcode.ts';
import { MAX_PRICE_CENTS } from './money.ts';

export const PRODUCT_UNITS = ['unit', 'kg', '100g'] as const;

export const productUnitSchema = z.enum(PRODUCT_UNITS);

/**
 * UTC with milliseconds, exactly what `Date.prototype.toISOString` produces. A single format
 * means timestamps can be compared as strings.
 */
export const timestampSchema = z.iso.datetime({ precision: 3 });

/** PostgreSQL rejects NUL in text, and one such row would block the whole sync batch. */
const hasNoNul = (value: string): boolean => !value.includes('\0');
const NUL_MESSAGE = 'El texto tiene caracteres no permitidos';

export const barcodeSchema = z
  .string()
  .transform((raw) => normalizeBarcode(raw).value)
  .pipe(
    z
      .string()
      .min(1, 'Escribe el código de barras')
      .max(80, 'El código no puede pasar de 80 caracteres')
      .refine(hasNoNul, NUL_MESSAGE),
  );

/** The fields a person fills in. */
export const productInputSchema = z.object({
  barcode: barcodeSchema.nullable(),
  name: z
    .string()
    .trim()
    .min(1, 'Escribe el nombre')
    .max(120, 'El nombre no puede pasar de 120 caracteres')
    .refine(hasNoNul, NUL_MESSAGE),
  description: z
    .string()
    .trim()
    .max(500, 'La descripción no puede pasar de 500 caracteres')
    .refine(hasNoNul, NUL_MESSAGE)
    .transform((text) => (text === '' ? null : text))
    .nullable(),
  priceCents: z
    .int('Escribe un precio válido')
    .min(0, 'El precio no puede ser negativo')
    .max(MAX_PRICE_CENTS, 'El precio es demasiado alto'),
  unit: productUnitSchema,
});

export const productSchema = productInputSchema.extend({
  id: z.uuid(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  deletedAt: timestampSchema.nullable(),
  /** Assigned by the server on every write; 0 until the product is first synchronized. */
  version: z.int().min(0),
});

export type ProductUnit = z.infer<typeof productUnitSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type Product = z.infer<typeof productSchema>;

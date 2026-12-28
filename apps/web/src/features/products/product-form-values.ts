import { productInputSchema, type ProductInput, type ProductUnit } from '@product-scan/shared';

/** What the form holds while it is being filled in. */
export interface ProductFormValues {
  barcode: string;
  hasNoBarcode: boolean;
  name: string;
  /** Null until a price is typed, so that a forgotten price is not saved as zero. */
  priceCents: number | null;
  unit: ProductUnit;
  description: string;
}

export type ProductFormErrors = Partial<Record<keyof ProductInput, string>>;

export type ParsedProductForm =
  { ok: true; input: ProductInput } | { ok: false; errors: ProductFormErrors };

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  barcode: '',
  hasNoBarcode: false,
  name: '',
  priceCents: null,
  unit: 'unit',
  description: '',
};

export function toFormValues(product: ProductInput): ProductFormValues {
  return {
    barcode: product.barcode ?? '',
    hasNoBarcode: product.barcode === null,
    name: product.name,
    priceCents: product.priceCents,
    unit: product.unit,
    description: product.description ?? '',
  };
}

export function parseProductForm(values: ProductFormValues): ParsedProductForm {
  const { hasNoBarcode, barcode, ...fields } = values;
  const result = productInputSchema.safeParse({
    ...fields,
    barcode: hasNoBarcode ? null : barcode,
  });
  if (result.success) return { ok: true, input: result.data };

  const errors: ProductFormErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ProductInput;
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}

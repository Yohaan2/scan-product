import { describe, expect, it } from 'vitest';
import {
  EMPTY_PRODUCT_FORM,
  parseProductForm,
  toFormValues,
  type ProductFormValues,
} from './product-form-values.ts';

const values: ProductFormValues = {
  barcode: '036000291452',
  hasNoBarcode: false,
  name: 'Harina',
  priceCents: 125050,
  unit: 'unit',
  description: '',
};

describe('parseProductForm', () => {
  it('returns normalized data', () => {
    expect(parseProductForm(values)).toEqual({
      ok: true,
      input: {
        barcode: '0036000291452',
        name: 'Harina',
        priceCents: 125050,
        unit: 'unit',
        description: null,
      },
    });
  });

  it('drops the barcode when the product has none', () => {
    const parsed = parseProductForm({ ...values, hasNoBarcode: true });
    expect(parsed).toMatchObject({ ok: true, input: { barcode: null } });
  });

  it('gives one message in Spanish for each missing field', () => {
    expect(parseProductForm(EMPTY_PRODUCT_FORM)).toEqual({
      ok: false,
      errors: {
        barcode: 'Escribe el código de barras',
        name: 'Escribe el nombre',
        priceCents: 'Escribe un precio válido',
      },
    });
  });

  it('gives back the same data after editing without changes', () => {
    const parsed = parseProductForm(values);
    if (!parsed.ok) throw new Error('Expected valid values');
    expect(parseProductForm(toFormValues(parsed.input))).toEqual(parsed);
  });
});

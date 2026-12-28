import { formatBolivars, type ProductUnit } from '@product-scan/shared';

export const UNIT_LABELS: Record<ProductUnit, string> = {
  unit: 'unidad',
  kg: 'kg',
  '100g': '100 g',
};

export function formatPriceWithUnit(product: { priceCents: number; unit: ProductUnit }): string {
  return `${formatBolivars(product.priceCents)} / ${UNIT_LABELS[product.unit]}`;
}

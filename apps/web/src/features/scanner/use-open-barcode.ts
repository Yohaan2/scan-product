import { normalizeBarcode, type BarcodeFormat } from '@product-scan/shared';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { findProductByBarcode } from '../../db/product-repository.ts';

/** Opens the product with that barcode, or the registration form when there is none. */
export function useOpenBarcode() {
  const navigate = useNavigate();

  return useCallback(
    async (raw: string, format?: BarcodeFormat): Promise<void> => {
      const { value } = normalizeBarcode(raw, format);
      if (value === '') return;

      const product = await findProductByBarcode(value);
      await navigate(
        product === undefined
          ? `/productos/nuevo?${new URLSearchParams({ codigo: value }).toString()}`
          : `/productos/${product.id}`,
      );
    },
    [navigate],
  );
}

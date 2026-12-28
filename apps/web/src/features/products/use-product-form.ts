import type { ProductInput } from '@product-scan/shared';
import { useState } from 'react';
import type { LocalProduct } from '../../db/database.ts';
import type { SaveResult } from '../../db/product-repository.ts';
import { useToast } from '../../shared/toast-context.ts';
import {
  parseProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from './product-form-values.ts';

interface ProductFormOptions {
  initialValues: ProductFormValues;
  save: (input: ProductInput) => Promise<SaveResult>;
}

export function useProductForm({ initialValues, save }: ProductFormOptions) {
  const showToast = useToast();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [duplicate, setDuplicate] = useState<LocalProduct | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function change(changes: Partial<ProductFormValues>): void {
    setValues((current) => ({ ...current, ...changes }));
    if ('barcode' in changes || 'hasNoBarcode' in changes) setDuplicate(null);
  }

  async function submit(onSaved: (product: LocalProduct) => void): Promise<void> {
    const parsed = parseProductForm(values);
    setErrors(parsed.ok ? {} : parsed.errors);
    setDuplicate(null);
    if (!parsed.ok || isSaving) return;

    setIsSaving(true);
    try {
      const result = await save(parsed.input);
      if (result.status === 'saved') onSaved(result.product);
      else if (result.status === 'duplicate') setDuplicate(result.product);
      else showToast('Este producto ya fue eliminado', 'danger');
    } catch {
      showToast('No se pudo guardar. Inténtalo de nuevo', 'danger');
    } finally {
      setIsSaving(false);
    }
  }

  return { values, errors, duplicate, isSaving, change, submit };
}

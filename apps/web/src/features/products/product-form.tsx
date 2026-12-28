import type { ProductInput } from '@product-scan/shared';
import { useEffect, useRef } from 'react';
import type { LocalProduct } from '../../db/database.ts';
import type { SaveResult } from '../../db/product-repository.ts';
import { Button } from '../../shared/components/button.tsx';
import { Field } from '../../shared/components/field.tsx';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';
import { Notice } from '../../shared/components/notice.tsx';
import { Page } from '../../shared/components/page.tsx';
import { BarcodeField } from './barcode-field.tsx';
import { PriceInput } from './price-input.tsx';
import type { ProductFormValues } from './product-form-values.ts';
import { UnitPicker } from './unit-picker.tsx';
import { useProductForm } from './use-product-form.ts';
import { useRepeatedName } from './use-products.ts';

interface ProductFormProps {
  title: string;
  backTo: string;
  initialValues: ProductFormValues;
  /** Missing when registering a new product. */
  productId?: string;
  save: (input: ProductInput) => Promise<SaveResult>;
  onSaved: (product: LocalProduct) => void;
  onSavedScanNext?: (product: LocalProduct) => void;
}

export function ProductForm(props: ProductFormProps) {
  const { title, backTo, initialValues, productId, save, onSaved, onSavedScanNext } = props;
  const form = useProductForm({ initialValues, save });
  const { values, errors, duplicate, change } = form;
  const hasRepeatedName = useRepeatedName(values.name, productId);

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors, duplicate]);

  return (
    <form
      ref={formRef}
      noValidate
      className="min-h-full"
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit(onSaved);
      }}
    >
      <Page
        title={title}
        backTo={backTo}
        actions={
          <div className="grid auto-cols-fr grid-flow-col gap-2">
            <Button type="submit" disabled={form.isSaving}>
              Guardar
            </Button>
            {onSavedScanNext !== undefined && (
              <Button
                variant="secondary"
                disabled={form.isSaving}
                onClick={() => {
                  void form.submit(onSavedScanNext);
                }}
              >
                Guardar y escanear otro
              </Button>
            )}
          </div>
        }
      >
        <BarcodeField
          barcode={values.barcode}
          hasNoBarcode={values.hasNoBarcode}
          error={errors.barcode}
          duplicate={duplicate}
          onChange={change}
        />

        <Field id="name" label="Nombre" error={errors.name}>
          <input
            id="name"
            type="text"
            autoComplete="off"
            maxLength={120}
            value={values.name}
            onChange={(event) => {
              change({ name: event.target.value });
            }}
            aria-invalid={errors.name !== undefined}
            aria-describedby="name-error"
            className={INPUT_STYLES}
          />
          {values.hasNoBarcode && hasRepeatedName && (
            <Notice tone="warning">Ya existe un producto sin código con ese nombre.</Notice>
          )}
        </Field>

        <Field id="price" label="Precio" error={errors.priceCents}>
          <PriceInput
            id="price"
            cents={values.priceCents}
            invalid={errors.priceCents !== undefined}
            onChange={(priceCents) => {
              change({ priceCents });
            }}
          />
        </Field>

        <UnitPicker
          value={values.unit}
          onChange={(unit) => {
            change({ unit });
          }}
        />

        <Field id="description" label="Descripción" hint="(opcional)" error={errors.description}>
          <textarea
            id="description"
            rows={3}
            maxLength={500}
            value={values.description}
            onChange={(event) => {
              change({ description: event.target.value });
            }}
            aria-invalid={errors.description !== undefined}
            aria-describedby="description-error"
            className={INPUT_STYLES}
          />
        </Field>
      </Page>
    </form>
  );
}

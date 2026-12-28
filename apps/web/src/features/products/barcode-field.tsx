import { normalizeBarcode } from '@product-scan/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import type { LocalProduct } from '../../db/database.ts';
import { Button } from '../../shared/components/button.tsx';
import { Field } from '../../shared/components/field.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { INPUT_STYLES } from '../../shared/components/input-styles.ts';
import { Notice } from '../../shared/components/notice.tsx';
import { ScanDialog } from '../scanner/scan-dialog.tsx';
import type { ProductFormValues } from './product-form-values.ts';

interface BarcodeFieldProps {
  barcode: string;
  hasNoBarcode: boolean;
  error: string | undefined;
  duplicate: LocalProduct | null;
  onChange: (changes: Partial<ProductFormValues>) => void;
}

export function BarcodeField(props: BarcodeFieldProps) {
  const { barcode, hasNoBarcode, error, duplicate, onChange } = props;
  const [isScanning, setIsScanning] = useState(false);
  const hasWrongCheckDigit = normalizeBarcode(barcode).checkDigit === 'invalid';

  return (
    <div className="flex flex-col gap-2">
      {!hasNoBarcode && (
        <Field id="barcode" label="Código de barras" error={error}>
          <div className="flex gap-2">
            <input
              id="barcode"
              type="text"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={barcode}
              onChange={(event) => {
                onChange({ barcode: event.target.value });
              }}
              aria-invalid={error !== undefined || duplicate !== null}
              aria-describedby="barcode-error"
              className={INPUT_STYLES}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setIsScanning(true);
              }}
            >
              <Icon name="scan" />
              Escanear
            </Button>
          </div>
          {hasWrongCheckDigit && (
            <Notice tone="warning">
              Revisa el código: el último dígito no coincide. Puedes guardarlo así si es correcto.
            </Notice>
          )}
          {duplicate !== null && (
            <Notice tone="danger">
              <span role="alert">Ese código ya es de «{duplicate.name}».</span>{' '}
              <Link to={`/productos/${duplicate.id}`} className="font-semibold underline">
                Ver producto
              </Link>
            </Notice>
          )}
        </Field>
      )}
      {isScanning && (
        <ScanDialog
          onCode={({ rawValue, format }) => {
            onChange({ barcode: normalizeBarcode(rawValue, format).value });
            setIsScanning(false);
          }}
          onClose={() => {
            setIsScanning(false);
          }}
        />
      )}
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3">
        Este producto no tiene código
        <input
          type="checkbox"
          role="switch"
          checked={hasNoBarcode}
          onChange={(event) => {
            onChange({ hasNoBarcode: event.target.checked });
          }}
          className="relative h-8 w-14 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-accent bg-surface transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-6 before:rounded-full before:bg-accent before:transition-transform checked:bg-primary checked:before:translate-x-6"
        />
      </label>
    </div>
  );
}

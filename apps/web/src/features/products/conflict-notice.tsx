import { Link } from 'react-router';
import type { LocalProduct } from '../../db/database.ts';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { Notice } from '../../shared/components/notice.tsx';
import { useBarcodeOwner } from './use-products.ts';

export function ConflictNotice({ product }: { product: LocalProduct }) {
  const owner = useBarcodeOwner(product.barcode);
  return (
    <div role="alert" className="flex flex-col gap-2">
      <Notice tone="danger">
        El código {product.barcode} ya es de{' '}
        {owner === undefined ? 'otro producto' : `«${owner.name}»`}. Tus cambios están guardados
        solo en este teléfono hasta que lo corrijas.
      </Notice>
      <Link to="editar" className={buttonStyles('secondary')}>
        Corregir código
      </Link>
    </div>
  );
}

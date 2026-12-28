import { formatBolivars } from '@product-scan/shared';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { LocalProduct } from '../../db/database.ts';
import { deleteProduct } from '../../db/product-repository.ts';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { Button } from '../../shared/components/button.tsx';
import { ConfirmDialog } from '../../shared/components/confirm-dialog.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { Page } from '../../shared/components/page.tsx';
import { useToast } from '../../shared/toast-context.ts';
import { DollarPrice } from '../exchange-rate/dollar-price.tsx';
import { ConflictNotice } from './conflict-notice.tsx';
import { UNIT_LABELS } from './price-label.ts';
import { ProductNotFound } from './product-not-found.tsx';
import { useProduct } from './use-products.ts';

export function ProductDetailsPage() {
  const { id = '' } = useParams();
  const lookup = useProduct(id);

  if (lookup.status === 'loading') return null;
  if (lookup.status === 'missing') return <ProductNotFound />;
  return <ProductDetails product={lookup.product} />;
}

function ProductDetails({ product }: { product: LocalProduct }) {
  const navigate = useNavigate();
  const showToast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);

  async function confirmDelete(): Promise<void> {
    setIsConfirming(false);
    try {
      await deleteProduct(product.id);
      showToast('Producto eliminado');
      await navigate('/productos', { replace: true });
    } catch {
      showToast('No se pudo eliminar. Inténtalo de nuevo', 'danger');
    }
  }

  return (
    <Page
      title="Producto"
      backTo="/productos"
      actions={
        <>
          <Link to="/" className={buttonStyles()}>
            <Icon name="scan" />
            Escanear otro
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link to="editar" className={buttonStyles('secondary')}>
              <Icon name="edit" className="size-5" />
              Editar
            </Link>
            <Button
              variant="danger"
              onClick={() => {
                setIsConfirming(true);
              }}
            >
              <Icon name="trash" className="size-5" />
              Eliminar
            </Button>
          </div>
        </>
      }
    >
      {product.syncStatus === 'conflict' && <ConflictNotice product={product} />}
      <article className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
        <h2 className="text-2xl font-bold wrap-anywhere">{product.name}</h2>
        <p className="text-accent">
          <span className="block text-5xl font-extrabold tracking-tight wrap-anywhere tabular-nums">
            {formatBolivars(product.priceCents)}
          </span>
          <span className="text-lg font-semibold">por {UNIT_LABELS[product.unit]}</span>
        </p>
        <DollarPrice priceCents={product.priceCents} />
        {product.description !== null && (
          <p className="wrap-anywhere whitespace-pre-line">{product.description}</p>
        )}
        <p className="border-t border-border pt-4 wrap-anywhere text-text-muted">
          {product.barcode === null ? 'Sin código de barras' : `Código: ${product.barcode}`}
        </p>
      </article>

      {isConfirming && (
        <ConfirmDialog
          title="¿Eliminar producto?"
          message={`«${product.name}» dejará de aparecer en todos los teléfonos.`}
          confirmLabel="Eliminar"
          onConfirm={() => {
            void confirmDelete();
          }}
          onCancel={() => {
            setIsConfirming(false);
          }}
        />
      )}
    </Page>
  );
}

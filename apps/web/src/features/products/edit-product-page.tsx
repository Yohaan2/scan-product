import { useParams } from 'react-router';
import type { LocalProduct } from '../../db/database.ts';
import { updateProduct } from '../../db/product-repository.ts';
import { useToast } from '../../shared/toast-context.ts';
import { useGoBack } from '../../shared/use-go-back.ts';
import { toFormValues } from './product-form-values.ts';
import { ProductForm } from './product-form.tsx';
import { ProductNotFound } from './product-not-found.tsx';
import { useProduct } from './use-products.ts';

export function EditProductPage() {
  const { id = '' } = useParams();
  const lookup = useProduct(id);

  if (lookup.status === 'loading') return null;
  if (lookup.status === 'missing') return <ProductNotFound />;
  return <EditProductForm key={id} product={lookup.product} />;
}

function EditProductForm({ product }: { product: LocalProduct }) {
  const showToast = useToast();
  const detailsPath = `/productos/${product.id}`;
  const goBack = useGoBack(detailsPath);

  return (
    <ProductForm
      title="Editar producto"
      backTo={detailsPath}
      productId={product.id}
      initialValues={toFormValues(product)}
      save={(input) => updateProduct(product.id, input)}
      onSaved={() => {
        showToast('Cambios guardados');
        goBack();
      }}
    />
  );
}

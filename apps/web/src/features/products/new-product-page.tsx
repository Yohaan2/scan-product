import { useNavigate, useSearchParams } from 'react-router';
import { createProduct } from '../../db/product-repository.ts';
import { useToast } from '../../shared/toast-context.ts';
import { EMPTY_PRODUCT_FORM } from './product-form-values.ts';
import { ProductForm } from './product-form.tsx';

export function NewProductPage() {
  const navigate = useNavigate();
  const showToast = useToast();
  const [params] = useSearchParams();

  return (
    <ProductForm
      title="Registrar producto"
      backTo="/productos"
      initialValues={{
        ...EMPTY_PRODUCT_FORM,
        barcode: params.get('codigo') ?? '',
        hasNoBarcode: params.has('sinCodigo'),
      }}
      save={createProduct}
      onSaved={(product) => {
        showToast('Producto guardado');
        void navigate(`/productos/${product.id}`, { replace: true });
      }}
      onSavedScanNext={(product) => {
        showToast(`Guardado: ${product.name}`);
        void navigate('/', { replace: true });
      }}
    />
  );
}

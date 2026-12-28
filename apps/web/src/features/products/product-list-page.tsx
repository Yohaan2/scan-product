import { Link } from 'react-router';
import type { LocalProduct } from '../../db/database.ts';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { EmptyState } from '../../shared/components/empty-state.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { Notice } from '../../shared/components/notice.tsx';
import { Page } from '../../shared/components/page.tsx';
import { SearchInput } from '../../shared/components/search-input.tsx';
import { InstallNotice } from '../pwa/install-notice.tsx';
import { MissingCatalogNotice } from '../sync/missing-catalog-notice.tsx';
import { formatPriceWithUnit } from './price-label.ts';
import { useListFilter } from './use-list-filter.ts';
import { useProductList } from './use-products.ts';

export function ProductListPage() {
  const { search, setSearch, onlyWithoutBarcode, setOnlyWithoutBarcode } = useListFilter();
  const products = useProductList({ search, onlyWithoutBarcode });
  const isFiltered = search.trim() !== '' || onlyWithoutBarcode;

  return (
    <Page
      title="Productos"
      actions={
        <Link to="/productos/nuevo" className={buttonStyles()}>
          <Icon name="plus" />
          Registrar producto
        </Link>
      }
    >
      <MissingCatalogNotice />
      <InstallNotice />
      <SearchInput label="Buscar por nombre o código" value={search} onChange={setSearch} />
      <button
        type="button"
        aria-pressed={onlyWithoutBarcode}
        onClick={() => {
          setOnlyWithoutBarcode(!onlyWithoutBarcode);
        }}
        className="inline-flex min-h-12 items-center gap-2 self-start rounded-control border border-accent bg-surface px-4 aria-pressed:bg-primary aria-pressed:font-semibold"
      >
        {onlyWithoutBarcode && <Icon name="check" className="size-5" />}
        Sin código
      </button>

      {products?.length === 0 &&
        (isFiltered ? (
          <EmptyState icon="search" title="Ningún producto coincide" />
        ) : (
          <EmptyState icon="basket" title="Aún no hay productos">
            <p className="text-text-muted">Registra el primero para empezar.</p>
          </EmptyState>
        ))}

      {products !== undefined && products.length > 0 && (
        <ul className="flex flex-col gap-2">
          {products.map((product) => (
            <ProductRow key={product.id} product={product} />
          ))}
        </ul>
      )}
    </Page>
  );
}

function ProductRow({ product }: { product: LocalProduct }) {
  return (
    <li>
      <Link
        to={`/productos/${product.id}`}
        className="flex min-h-16 flex-col justify-center gap-0.5 rounded-card border border-border bg-surface px-4 py-3"
      >
        <span className="font-semibold wrap-anywhere">{product.name}</span>
        <span className="font-bold text-accent">{formatPriceWithUnit(product)}</span>
        <span className="text-sm wrap-anywhere text-text-muted">
          {product.barcode ?? 'Sin código'}
        </span>
        {product.syncStatus === 'conflict' && (
          <Notice tone="danger">Código repetido: hay que corregirlo</Notice>
        )}
      </Link>
    </li>
  );
}

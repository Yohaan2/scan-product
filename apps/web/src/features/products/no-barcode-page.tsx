import { Link } from 'react-router';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { EmptyState } from '../../shared/components/empty-state.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { Page } from '../../shared/components/page.tsx';
import { SearchInput } from '../../shared/components/search-input.tsx';
import { formatPriceWithUnit } from './price-label.ts';
import { useListFilter } from './use-list-filter.ts';
import { useProductList } from './use-products.ts';

export function NoBarcodePage() {
  const { search, setSearch } = useListFilter();
  const products = useProductList({ search, onlyWithoutBarcode: true });

  return (
    <Page
      title="Sin código"
      backTo="/"
      actions={
        <Link to="/productos/nuevo?sinCodigo=1" className={buttonStyles('secondary')}>
          <Icon name="plus" />
          Registrar sin código
        </Link>
      }
    >
      <SearchInput label="Buscar por nombre" value={search} onChange={setSearch} />

      {products?.length === 0 && (
        <EmptyState
          icon="basket"
          title={
            search.trim() === '' ? 'Aún no hay productos sin código' : 'Ningún producto coincide'
          }
        />
      )}

      {products !== undefined && products.length > 0 && (
        <ul className="grid grid-cols-2 gap-3">
          {products.map((product) => (
            <li key={product.id}>
              <Link
                to={`/productos/${product.id}`}
                className="flex h-full min-h-24 flex-col items-center justify-center gap-1 rounded-card border border-accent bg-surface p-3 text-center"
              >
                <span className="text-lg font-semibold wrap-anywhere">{product.name}</span>
                <span className="text-accent">{formatPriceWithUnit(product)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}

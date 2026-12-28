import { Link } from 'react-router';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { EmptyState } from '../../shared/components/empty-state.tsx';
import { Page } from '../../shared/components/page.tsx';

export function ProductNotFound() {
  return (
    <Page title="Producto" backTo="/productos">
      <EmptyState icon="search" title="Este producto ya no existe">
        <Link to="/productos" className={buttonStyles()}>
          Ver productos
        </Link>
      </EmptyState>
    </Page>
  );
}

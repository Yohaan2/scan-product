import { Link } from 'react-router';
import { Notice } from '../../shared/components/notice.tsx';
import { useSyncState, useSyncSummary } from './use-sync.ts';

/** For a new phone that has not been able to download the products yet. */
export function MissingCatalogNotice() {
  const { failure } = useSyncState();
  const summary = useSyncSummary();
  if (summary === undefined || summary.lastSyncedAt !== undefined || failure === null) return null;

  if (failure === 'unauthorized') {
    return (
      <Notice tone="danger">
        Este teléfono necesita la clave de acceso para bajar los productos.{' '}
        <Link to="/ajustes" className="font-semibold underline">
          Escribir la clave
        </Link>
      </Notice>
    );
  }
  return (
    <Notice tone="info">
      Este teléfono aún no tiene los productos del negocio. Conéctalo a internet una vez para
      bajarlos; después funcionará sin conexión.
    </Notice>
  );
}

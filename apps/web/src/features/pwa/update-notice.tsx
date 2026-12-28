import { useLocation } from 'react-router';
import { Button } from '../../shared/components/button.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { applyUpdate, useUpdateReady } from './app-update.ts';

/** Waits while a product is being registered or edited: updating would lose what was typed. */
export function UpdateNotice() {
  const isUpdateReady = useUpdateReady();
  const { pathname } = useLocation();
  const isInForm = /\/(nuevo|editar)$/.test(pathname);
  if (!isUpdateReady || isInForm) return null;

  return (
    <div
      role="status"
      className="mx-4 mt-2 flex items-center gap-2 rounded-control bg-info px-3 py-2 font-semibold"
    >
      <Icon name="sync" className="size-5" />
      <span className="flex-1">Hay una versión nueva</span>
      <Button variant="secondary" onClick={applyUpdate}>
        Actualizar
      </Button>
    </div>
  );
}

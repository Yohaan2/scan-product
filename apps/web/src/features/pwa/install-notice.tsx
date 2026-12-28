import { Link } from 'react-router';
import { Button } from '../../shared/components/button.tsx';
import { buttonStyles } from '../../shared/components/button-styles.ts';
import { dismissInstallNotice, useInstallMethod, useInstallNoticeDismissed } from './install.ts';

export function InstallNotice() {
  const method = useInstallMethod();
  const isDismissed = useInstallNoticeDismissed();
  if (method === null || isDismissed) return null;

  return (
    <aside className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p>
        <strong>Instala la app en este teléfono.</strong> Abre más rápido y los productos quedan
        mejor guardados.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => void dismissInstallNotice()}>
          Ahora no
        </Button>
        <Link to="/ajustes" className={buttonStyles()}>
          Cómo instalarla
        </Link>
      </div>
    </aside>
  );
}

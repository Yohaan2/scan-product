import { Button } from '../../shared/components/button.tsx';
import { Notice } from '../../shared/components/notice.tsx';
import { useSyncSummary } from '../sync/use-sync.ts';
import { promptInstallation, useInstallMethod } from './install.ts';

export function InstallSettings() {
  const method = useInstallMethod();
  if (method === null) return null;

  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Instalar la app</h2>
      {method === 'button' && (
        <Button onClick={() => void promptInstallation()}>Instalar en este dispositivo</Button>
      )}
      {method === 'menu' && (
        <p>
          Abre el menú del navegador y elige <strong>Instalar app</strong> o{' '}
          <strong>Agregar a la pantalla principal</strong>.
        </p>
      )}
      {method === 'ios' && <IosInstructions />}
    </section>
  );
}

/** On an iPhone the installed app does not share its data with Safari. */
function IosInstructions() {
  const pendingCount = useSyncSummary()?.pendingCount ?? 0;
  return (
    <>
      {pendingCount > 0 && (
        <Notice tone="warning">
          Sincroniza antes de instalarla: los cambios por subir se quedarían aquí, en el navegador.
        </Notice>
      )}
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        <li>
          Toca <strong>Compartir</strong>. Si no lo ves, está en el menú de los tres puntos.
        </li>
        <li>
          Elige <strong>Agregar a inicio</strong>.
        </li>
        <li>
          Abre la app desde su ícono, la primera vez con internet, para que baje los productos. Si
          el negocio usa clave de acceso, te la pedirá de nuevo.
        </li>
      </ol>
    </>
  );
}

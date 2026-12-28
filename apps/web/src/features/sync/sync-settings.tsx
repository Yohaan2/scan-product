import { Link } from 'react-router';
import { Button } from '../../shared/components/button.tsx';
import { Icon } from '../../shared/components/icon.tsx';
import { Notice } from '../../shared/components/notice.tsx';
import { formatDateTime } from '../../shared/format-date.ts';
import { syncEngine } from './start-sync.ts';
import { describeSyncStatus } from './sync-status.ts';
import { useSyncState, useSyncSummary } from './use-sync.ts';

export function SyncSettings() {
  const state = useSyncState();
  const summary = useSyncSummary();
  if (summary === undefined) return null;

  const { tone, label } = describeSyncStatus(state, summary);
  const { conflicts, lastSyncedAt, pendingCount } = summary;

  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Sincronización</h2>
      <Notice tone={tone}>{label}</Notice>
      <dl className="grid grid-cols-[1fr_auto] gap-y-1">
        <dt>Cambios por subir</dt>
        <dd className="text-right font-semibold">{pendingCount}</dd>
        <dt>Última vez</dt>
        <dd className="text-right font-semibold">
          {lastSyncedAt === undefined ? 'Nunca' : formatDateTime(lastSyncedAt)}
        </dd>
      </dl>
      {conflicts.length > 0 && (
        <div>
          <p>Estos productos no se subieron porque su código ya es de otro:</p>
          <ul>
            {conflicts.map(({ id, name }) => (
              <li key={id}>
                <Link
                  to={`/productos/${id}`}
                  className="flex min-h-12 items-center font-semibold wrap-anywhere text-accent underline"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Button disabled={state.isSyncing} onClick={() => void syncEngine.syncNow()}>
        <Icon name="sync" />
        {state.isSyncing ? 'Sincronizando…' : 'Sincronizar ahora'}
      </Button>
    </section>
  );
}

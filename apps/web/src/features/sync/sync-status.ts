import type { SyncSummary } from '../../db/sync-repository.ts';
import type { IconName } from '../../shared/components/icon.tsx';
import type { NoticeTone } from '../../shared/components/notice-styles.ts';
import type { SyncState } from './sync-engine.ts';

export interface SyncStatus {
  tone: NoticeTone;
  icon: IconName;
  label: string;
}

/** Sums everything up in one short sentence, with the most urgent matter first. */
export function describeSyncStatus(state: SyncState, summary: SyncSummary): SyncStatus {
  const { pendingCount, conflicts, lastSyncedAt } = summary;
  const waiting = pendingCount === 0 ? '' : `, ${String(pendingCount)} por subir`;

  if (state.failure === 'unauthorized') {
    return { tone: 'danger', icon: 'alert', label: `Falta la clave de acceso${waiting}` };
  }
  if (conflicts.length > 0) {
    const label =
      conflicts.length === 1
        ? '1 código repetido por corregir'
        : `${String(conflicts.length)} códigos repetidos por corregir`;
    return { tone: 'danger', icon: 'alert', label };
  }
  // The routine check every minute is not worth a flicker.
  if (state.isSyncing && (pendingCount > 0 || lastSyncedAt === undefined)) {
    return { tone: 'info', icon: 'sync', label: 'Sincronizando' };
  }
  if (state.failure === 'offline') {
    return { tone: 'info', icon: 'offline', label: `Sin conexión${waiting}` };
  }
  if (state.failure === 'error') {
    return { tone: 'danger', icon: 'alert', label: `No se pudo sincronizar${waiting}` };
  }
  if (pendingCount > 0) {
    return { tone: 'warning', icon: 'sync', label: `${String(pendingCount)} por subir` };
  }
  return lastSyncedAt === undefined
    ? { tone: 'info', icon: 'sync', label: 'Sincronizando' }
    : { tone: 'success', icon: 'check', label: 'Al día' };
}

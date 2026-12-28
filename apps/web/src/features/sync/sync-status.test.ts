import { describe, expect, it } from 'vitest';
import type { LocalProduct } from '../../db/database.ts';
import type { SyncSummary } from '../../db/sync-repository.ts';
import type { SyncState } from './sync-engine.ts';
import { describeSyncStatus } from './sync-status.ts';

const conflict = {} as LocalProduct;
const idle: SyncState = { isSyncing: false, failure: null };
const summary: SyncSummary = {
  pendingCount: 0,
  conflicts: [],
  lastSyncedAt: '2026-12-28T12:00:00.000Z',
};

describe('describeSyncStatus', () => {
  it.each<[string, Partial<SyncState>, Partial<SyncSummary>]>([
    ['Al día', {}, {}],
    ['Al día', { isSyncing: true }, {}],
    ['Sincronizando', { isSyncing: true }, { pendingCount: 1 }],
    ['Sincronizando', {}, { lastSyncedAt: undefined }],
    ['3 por subir', {}, { pendingCount: 3 }],
    ['Sin conexión', { failure: 'offline' }, {}],
    ['Sin conexión, 3 por subir', { failure: 'offline' }, { pendingCount: 3 }],
    ['No se pudo sincronizar', { failure: 'error' }, {}],
    ['Falta la clave de acceso', { failure: 'unauthorized' }, { conflicts: [conflict] }],
    ['1 código repetido por corregir', { failure: 'offline' }, { conflicts: [conflict] }],
    ['2 códigos repetidos por corregir', {}, { conflicts: [conflict, conflict] }],
  ])('says "%s"', (label, state, changes) => {
    expect(describeSyncStatus({ ...idle, ...state }, { ...summary, ...changes }).label).toBe(label);
  });
});

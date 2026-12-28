import { useSyncExternalStore } from 'react';
import { createStore } from '../../shared/create-store.ts';

const CHECK_INTERVAL_MS = 60 * 60_000;

let registration: ServiceWorkerRegistration | undefined;
const updateReady = createStore(false);

/** Without a controller this is the first installation, and there is nothing to update. */
function watchInstallation(worker: ServiceWorker | null): void {
  worker?.addEventListener('statechange', () => {
    if (worker.state === 'installed' && navigator.serviceWorker.controller !== null) {
      updateReady.set(true);
    }
  });
}

/**
 * Registers the service worker that opens the app offline, and looks for new versions. It replaces
 * the client of `vite-plugin-pwa`, which reloads every open tab, even in the middle of a form.
 */
export async function startAppUpdates(): Promise<void> {
  // In development it would keep serving old files.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  try {
    registration = await navigator.serviceWorker.register('/sw.js');
  } catch (error) {
    console.error('The app will not open offline', error);
    return;
  }

  const { installing, waiting } = registration;
  if (waiting !== null) updateReady.set(true);
  watchInstallation(installing);
  registration.addEventListener('updatefound', () => {
    watchInstallation(registration?.installing ?? null);
  });

  // An installed app can stay open for days, and browsers only check when it is opened.
  setInterval(checkForUpdate, CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
}

function checkForUpdate(): void {
  // It fails without connection, and there will be another chance.
  registration?.update().catch(() => undefined);
}

/** Reloads with the new version. */
export function applyUpdate(): void {
  const waiting = registration?.waiting ?? null;
  if (waiting === null) {
    // Another tab already activated it, and this one only needs to load it.
    window.location.reload();
    return;
  }
  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => {
      window.location.reload();
    },
    { once: true },
  );
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(updateReady.subscribe, updateReady.get);
}

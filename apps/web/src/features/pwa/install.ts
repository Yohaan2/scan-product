import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { getMeta, setMeta } from '../../db/meta-repository.ts';
import { createStore } from '../../shared/create-store.ts';
import { chooseInstallMethod, type InstallMethod } from './install-method.ts';

/** Only Chromium has it, and TypeScript does not include it. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
  interface Navigator {
    /** Only in Safari: true when the app was opened from the home screen. */
    standalone?: boolean;
  }
}

const isInstalled = createStore(false);
const promptEvent = createStore<BeforeInstallPromptEvent | null>(null);

/** The browser offers it only once, soon after loading, so this has to be listening already. */
export function watchInstallation(): void {
  isInstalled.set(
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  );
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    promptEvent.set(event);
  });
  window.addEventListener('appinstalled', () => {
    isInstalled.set(true);
  });
}

/** Opens the dialog of the browser, which can be used only once. */
export async function promptInstallation(): Promise<void> {
  const event = promptEvent.get();
  promptEvent.set(null);
  await event?.prompt();
}

export function useInstallMethod(): InstallMethod {
  const installed = useSyncExternalStore(isInstalled.subscribe, isInstalled.get);
  const event = useSyncExternalStore(promptEvent.subscribe, promptEvent.get);
  return chooseInstallMethod({
    isInstalled: installed,
    canPrompt: event !== null,
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
  });
}

/** True also while loading, so that the notice does not flash. */
export function useInstallNoticeDismissed(): boolean {
  return useLiveQuery(async () => (await getMeta('installNoticeDismissed')) ?? false, [], true);
}

export async function dismissInstallNotice(): Promise<void> {
  await setMeta('installNoticeDismissed', true);
}

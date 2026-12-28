import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './app/router.tsx';
import { startAppUpdates } from './features/pwa/app-update.ts';
import { watchInstallation } from './features/pwa/install.ts';
import { startSync } from './features/sync/start-sync.ts';
import { ToastProvider } from './shared/components/toast-provider.tsx';
import './styles/index.css';

const root = document.getElementById('root');
if (root === null) throw new Error('Missing #root element');

watchInstallation();
startSync();
// Downloading the whole app for offline use should not slow down its first screen.
window.addEventListener('load', () => void startAppUpdates());
// Asks the browser not to delete the products when the phone runs out of space.
if ('storage' in navigator) void navigator.storage.persist();

createRoot(root).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);

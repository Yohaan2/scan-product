import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from './app/router.tsx';
import { startSync } from './features/sync/start-sync.ts';
import { ToastProvider } from './shared/components/toast-provider.tsx';
import './styles/index.css';

const root = document.getElementById('root');
if (root === null) throw new Error('Missing #root element');

startSync();
// Asks the browser not to delete the products when the phone runs out of space.
if ('storage' in navigator) void navigator.storage.persist();

createRoot(root).render(
  <StrictMode>
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  </StrictMode>,
);

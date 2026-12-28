import { Outlet } from 'react-router';
import { UpdateNotice } from '../features/pwa/update-notice.tsx';
import { SyncIndicator } from '../features/sync/sync-indicator.tsx';
import { BottomNav } from './bottom-nav.tsx';

export function Layout() {
  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <SyncIndicator />
      <UpdateNotice />
      <main className="flex-1 overflow-y-auto overscroll-contain">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

import { Outlet } from 'react-router';
import { BottomNav } from './bottom-nav.tsx';

export function Layout() {
  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <main className="flex-1 overflow-y-auto overscroll-contain">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

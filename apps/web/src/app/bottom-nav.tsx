import { Link, useLocation } from 'react-router';
import { Icon, type IconName } from '../shared/components/icon.tsx';

interface Tab {
  to: string;
  label: string;
  icon: IconName;
  isActive: (pathname: string) => boolean;
}

const TABS: Tab[] = [
  {
    to: '/',
    label: 'Escanear',
    icon: 'scan',
    isActive: (pathname) => pathname === '/' || pathname === '/sin-codigo',
  },
  {
    to: '/productos',
    label: 'Productos',
    icon: 'list',
    isActive: (pathname) => pathname.startsWith('/productos'),
  },
  {
    to: '/ajustes',
    label: 'Ajustes',
    icon: 'settings',
    isActive: (pathname) => pathname === '/ajustes',
  },
];

export function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Principal"
      className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-3 gap-2 p-2">
        {TABS.map((tab) => (
          <li key={tab.to}>
            <Link
              to={tab.to}
              aria-current={tab.isActive(pathname) ? 'page' : undefined}
              className="flex min-h-14 flex-col items-center justify-center rounded-control text-sm text-text-muted aria-[current=page]:bg-primary aria-[current=page]:font-semibold aria-[current=page]:text-text"
            >
              <Icon name={tab.icon} />
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

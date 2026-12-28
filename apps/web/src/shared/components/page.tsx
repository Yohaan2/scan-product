import type { ReactNode } from 'react';
import { useGoBack } from '../use-go-back.ts';
import { Icon } from './icon.tsx';

interface PageProps {
  title: string;
  /** Adds a back arrow, which leads here when there is no previous screen. */
  backTo?: string;
  /** Stays at the bottom, within reach of the thumb. */
  actions?: ReactNode;
  children: ReactNode;
}

export function Page({ title, backTo, actions, children }: PageProps) {
  return (
    <div className="flex min-h-full flex-col">
      <title>{`${title} · Product Scan`}</title>
      <header className="flex min-h-16 items-center gap-1 px-4 pt-2">
        {backTo !== undefined && <BackButton fallback={backTo} />}
        <h1 className="text-2xl font-bold">{title}</h1>
      </header>
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-6">{children}</div>
      {actions !== undefined && (
        <div className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-background px-4 py-3">
          {actions}
        </div>
      )}
    </div>
  );
}

function BackButton({ fallback }: { fallback: string }) {
  const goBack = useGoBack(fallback);
  return (
    <button
      type="button"
      aria-label="Volver"
      onClick={goBack}
      className="-ml-3 grid size-12 place-items-center rounded-control text-accent"
    >
      <Icon name="back" />
    </button>
  );
}

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ToastContext, type ShowToast } from '../toast-context.ts';
import type { NoticeTone } from './notice-styles.ts';
import { Notice } from './notice.tsx';

const VISIBLE_MS = 3500;

interface Toast {
  message: string;
  tone: NoticeTone;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const showToast = useCallback<ShowToast>((message, tone = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (toast === null) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, VISIBLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [toast]);

  return (
    <ToastContext value={showToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 mx-auto max-w-md px-4 font-semibold"
      >
        {toast !== null && <Notice tone={toast.tone}>{toast.message}</Notice>}
      </div>
    </ToastContext>
  );
}

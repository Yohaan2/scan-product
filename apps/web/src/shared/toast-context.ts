import { createContext, use } from 'react';
import type { NoticeTone } from './components/notice-styles.ts';

export type ShowToast = (message: string, tone?: NoticeTone) => void;

export const ToastContext = createContext<ShowToast | null>(null);

export function useToast(): ShowToast {
  const showToast = use(ToastContext);
  if (showToast === null) throw new Error('useToast needs a ToastProvider');
  return showToast;
}

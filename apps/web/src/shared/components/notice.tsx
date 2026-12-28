import type { ReactNode } from 'react';
import { Icon, type IconName } from './icon.tsx';

export type NoticeTone = 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<NoticeTone, { background: string; icon: IconName }> = {
  success: { background: 'bg-success', icon: 'check' },
  warning: { background: 'bg-warning', icon: 'alert' },
  danger: { background: 'bg-danger', icon: 'alert' },
  info: { background: 'bg-info', icon: 'alert' },
};

interface NoticeProps {
  tone: NoticeTone;
  children: ReactNode;
}

export function Notice({ tone, children }: NoticeProps) {
  const { background, icon } = TONES[tone];
  return (
    <div className={`flex items-start gap-2 rounded-control px-3 py-2 text-text ${background}`}>
      <Icon name={icon} className="mt-0.5 size-5" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

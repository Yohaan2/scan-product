import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';
import { NOTICE_BACKGROUNDS, type NoticeTone } from './notice-styles.ts';

interface NoticeProps {
  tone: NoticeTone;
  children: ReactNode;
}

export function Notice({ tone, children }: NoticeProps) {
  return (
    <div
      className={`flex items-start gap-2 rounded-control px-3 py-2 text-text ${NOTICE_BACKGROUNDS[tone]}`}
    >
      <Icon name={tone === 'success' ? 'check' : 'alert'} className="mt-0.5 size-5" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

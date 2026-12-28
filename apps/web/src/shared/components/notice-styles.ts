export type NoticeTone = 'success' | 'warning' | 'danger' | 'info';

export const NOTICE_BACKGROUNDS: Record<NoticeTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
};

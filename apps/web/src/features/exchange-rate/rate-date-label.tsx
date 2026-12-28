import { Icon } from '../../shared/components/icon.tsx';
import { NOTICE_BACKGROUNDS } from '../../shared/components/notice-styles.ts';
import { formatRateDate } from './rate-date.ts';
import type { CurrentRate } from './use-exchange-rate.ts';

/** Stands out when the rate is more than a day old. */
export function RateDateLabel({ rate }: { rate: CurrentRate }) {
  const text = `Tasa del ${formatRateDate(rate.effectiveAt)}`;
  if (!rate.isOld) return <span className="text-text-muted">{text}</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-control px-2.5 py-1 text-text ${NOTICE_BACKGROUNDS.warning}`}
    >
      <Icon name="alert" className="size-4" />
      {text}
    </span>
  );
}

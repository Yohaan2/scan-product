import { convertToDollarCents, formatDollars } from '@product-scan/shared';
import { RateDateLabel } from './rate-date-label.tsx';
import { useExchangeRate } from './use-exchange-rate.ts';

/** Nothing until there is a rate: bolivars are the real price. */
export function DollarPrice({ priceCents }: { priceCents: number }) {
  const rate = useExchangeRate()?.rate ?? null;
  if (rate === null) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-2xl font-bold wrap-anywhere tabular-nums">
        {formatDollars(convertToDollarCents(priceCents, rate.vesPerUsd))}
      </span>
      <RateDateLabel rate={rate} />
    </p>
  );
}

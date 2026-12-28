import { formatRate } from '@product-scan/shared';
import { ManualRateForm } from './manual-rate-form.tsx';
import { RateDateLabel } from './rate-date-label.tsx';
import { useExchangeRate } from './use-exchange-rate.ts';

export function ExchangeRateSettings() {
  const state = useExchangeRate();
  if (state === undefined) return null;

  const { rate, acceptsManualRate } = state;
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <h2 className="text-lg font-bold">Tasa del dólar</h2>
      {rate === null ? (
        <p>Todavía no hay tasa. Los precios se ven solo en bolívares.</p>
      ) : (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xl font-bold wrap-anywhere tabular-nums">
            Bs. {formatRate(rate.vesPerUsd)}
          </span>
          <RateDateLabel rate={rate} />
        </p>
      )}
      {acceptsManualRate ? (
        <ManualRateForm />
      ) : (
        rate !== null && (
          <p className="text-text-muted">Es la oficial y se actualiza sola con internet.</p>
        )
      )}
    </section>
  );
}

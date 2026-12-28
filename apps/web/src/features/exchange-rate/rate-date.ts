const DAY_MS = 24 * 60 * 60_000;

/** Rates belong to a day in Venezuela, whatever the time zone of the phone. */
const DAY_AND_MONTH = new Intl.DateTimeFormat('es-VE', {
  day: 'numeric',
  month: 'numeric',
  timeZone: 'America/Caracas',
});

export function formatRateDate(effectiveAt: string): string {
  const parts = DAY_AND_MONTH.formatToParts(new Date(effectiveAt));
  // `2-digit` is not reliable: some Spanish locales ignore it.
  const read = (type: 'day' | 'month') =>
    parts.find((part) => part.type === type)?.value.padStart(2, '0') ?? '';
  return `${read('day')}/${read('month')}`;
}

export function isRateOld(effectiveAt: string, now = Date.now()): boolean {
  return now - Date.parse(effectiveAt) > DAY_MS;
}

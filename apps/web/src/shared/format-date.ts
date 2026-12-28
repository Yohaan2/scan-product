const DATE_TIME = new Intl.DateTimeFormat('es-VE', { dateStyle: 'short', timeStyle: 'short' });

export function formatDateTime(isoDate: string): string {
  return DATE_TIME.format(new Date(isoDate));
}

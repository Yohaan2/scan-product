import { describe, expect, it } from 'vitest';
import { formatRateDate, isRateOld } from './rate-date.ts';

describe('formatRateDate', () => {
  it.each([
    ['2026-12-28T04:00:00.000Z', '28/12'],
    ['2026-12-29T03:59:59.999Z', '28/12'],
    ['2027-01-05T12:00:00.000Z', '05/01'],
  ])('shows %s as the day in Venezuela, %s', (date, text) => {
    expect(formatRateDate(date)).toBe(text);
  });
});

describe('isRateOld', () => {
  const now = Date.parse('2026-12-29T04:00:00.000Z');

  it.each([
    ['2026-12-28T04:00:00.000Z', false],
    ['2026-12-28T03:59:59.999Z', true],
    ['2026-12-30T04:00:00.000Z', false],
  ])('takes %s as old: %s', (date, expected) => {
    expect(isRateOld(date, now)).toBe(expected);
  });
});

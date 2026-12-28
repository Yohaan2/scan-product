import { describe, expect, it } from 'vitest';
import {
  MAX_PRICE_CENTS,
  convertToDollarCents,
  formatBolivars,
  formatDollars,
  formatRate,
  parseCentsInput,
  parseRateInput,
} from './money.ts';

describe('formatting', () => {
  it.each([
    [0, 'Bs. 0,00'],
    [5, 'Bs. 0,05'],
    [8500, 'Bs. 85,00'],
    [99999, 'Bs. 999,99'],
    [125050, 'Bs. 1.250,50'],
    [123456789, 'Bs. 1.234.567,89'],
    [MAX_PRICE_CENTS, 'Bs. 9.999.999.999.999,99'],
  ])('formats %i cents as %s', (cents, text) => {
    expect(formatBolivars(cents)).toBe(text);
  });

  it('formats dollars, including amounts beyond the safe integer range', () => {
    expect(formatDollars(3426n)).toBe('$ 34,26');
    expect(formatDollars(10n ** 18n)).toBe('$ 10.000.000.000.000.000,00');
  });

  it('rejects fractional cents', () => {
    expect(() => formatBolivars(10.5)).toThrow(RangeError);
  });
});

describe('parseCentsInput', () => {
  it.each([
    ['', 0],
    ['0,00', 0],
    ['125050', 125050],
    ['1.250,50', 125050],
    ['0,012', 12],
    ['1.250,5', 12505],
    ['9'.repeat(20), MAX_PRICE_CENTS],
  ])('reads %j as %i', (input, cents) => {
    expect(parseCentsInput(input)).toBe(cents);
  });
});

describe('convertToDollarCents', () => {
  it.each([
    [125050, '36.5', 3426n],
    [125050, '36.50000000', 3426n],
    [10000, '100', 100n],
    [0, '36.5', 0n],
    [1, '2', 1n],
    [1, '2.00000001', 0n],
    [100000, '949.22260000', 105n],
    [100, '0.00000001', 10_000_000_000n],
    [MAX_PRICE_CENTS, '1', 999_999_999_999_999n],
  ])('converts %i cents at %s', (cents, rate, expected) => {
    expect(convertToDollarCents(cents, rate)).toBe(expected);
  });
});

describe('formatRate', () => {
  it.each([
    ['949.22260000', '949,2226'],
    ['1104.41258700', '1.104,412587'],
    ['36.5', '36,50'],
    ['100', '100,00'],
  ])('formats %s as %s', (rate, text) => {
    expect(formatRate(rate)).toBe(text);
  });
});

describe('parseRateInput', () => {
  it.each([
    ['949,2226', '949.2226'],
    [' 949.22 ', '949.22'],
    ['1.104,41', '1104.41'],
    ['1104,412', '1104.412'],
    ['1104', '1104'],
  ])('reads %j as %s', (input, rate) => {
    expect(parseRateInput(input)).toBe(rate);
  });

  it.each(['', 'abc', '1.104', '949,', '1,104.41', '1.10,4', '-5'])('rejects %j', (input) => {
    expect(parseRateInput(input)).toBeNull();
  });
});

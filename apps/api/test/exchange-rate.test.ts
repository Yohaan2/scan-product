import { apiErrorSchema, exchangeRateResponseSchema } from '@product-scan/shared';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPool } from '../src/db/client.ts';
import type {
  ExchangeRateProvider,
  ProvidedRate,
} from '../src/modules/exchange-rate/providers/exchange-rate-provider.ts';
import { TEST_DATABASE_URL } from './database-url.ts';
import { buildApp, minutesFromNow } from './helpers.ts';

const HOUR = 60;
const PROVIDED = { vesPerUsd: '949.22260000', effectiveAt: '2026-12-28T04:00:00.000Z' };

const pool = createPool(TEST_DATABASE_URL);

beforeEach(async () => {
  await pool.query('truncate exchange_rates');
});

afterAll(async () => {
  await pool.end();
});

function buildHttpApp(fetchRate: () => Promise<ProvidedRate>) {
  const fetchMock = vi.fn(fetchRate);
  const provider: ExchangeRateProvider = {
    source: 'test',
    acceptsManualRate: false,
    fetchRate: fetchMock,
  };
  return { app: buildApp(pool, {}, provider), fetchMock };
}

const failing = () => Promise.reject(new Error('The provider is down'));

async function saveRate(minutesAgo: number, source = 'test'): Promise<void> {
  const date = minutesFromNow(-minutesAgo);
  await pool.query(
    'insert into exchange_rates (ves_per_usd, source, effective_at, fetched_at) values ($1, $2, $3, $3)',
    ['900', source, date],
  );
}

async function getRate(app: Express) {
  const response = await request(app).get('/api/exchange-rate');
  expect(response.status).toBe(200);
  return exchangeRateResponseSchema.parse(response.body);
}

const put = (app: Express, body: object) => request(app).put('/api/exchange-rate').send(body);

describe('automatic rate', () => {
  it('asks the provider the first time and keeps the answer', async () => {
    const { app, fetchMock } = buildHttpApp(() => Promise.resolve(PROVIDED));
    const first = await getRate(app);
    expect(first).toMatchObject({
      rate: { ...PROVIDED, source: 'test' },
      acceptsManualRate: false,
    });
    expect(await getRate(app)).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['uses a rate from less than six hours ago', 6 * HOUR - 1, 'test', '900.00000000'],
    ['renews one from more than six hours ago', 6 * HOUR + 1, 'test', PROVIDED.vesPerUsd],
    ['renews at once one that was typed by hand', 1, 'manual', PROVIDED.vesPerUsd],
  ])('%s', async (_case, minutesAgo, source, expected) => {
    await saveRate(minutesAgo, source);
    const { app } = buildHttpApp(() => Promise.resolve(PROVIDED));
    expect((await getRate(app)).rate?.vesPerUsd).toBe(expected);
  });

  it('returns the last known rate when the provider fails, without insisting', async () => {
    await saveRate(48 * HOUR);
    const { app, fetchMock } = buildHttpApp(failing);
    expect((await getRate(app)).rate?.vesPerUsd).toBe('900.00000000');
    expect((await getRate(app)).rate?.vesPerUsd).toBe('900.00000000');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('answers without a rate when there has never been one', async () => {
    const { app } = buildHttpApp(failing);
    expect((await getRate(app)).rate).toBeNull();
  });

  it('asks once for phones that arrive together', async () => {
    const { app, fetchMock } = buildHttpApp(async () => {
      await new Promise((resolve) => setTimeout(resolve, 200));
      return PROVIDED;
    });
    const answers = await Promise.all([getRate(app), getRate(app), getRate(app)]);
    expect(answers.map(({ rate }) => rate?.vesPerUsd)).toEqual(Array(3).fill(PROVIDED.vesPerUsd));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not accept a manual rate', async () => {
    const { app } = buildHttpApp(() => Promise.resolve(PROVIDED));
    const response = await put(app, { vesPerUsd: '950' });
    expect(response.status).toBe(409);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('manual_rate_disabled');
  });
});

describe('manual rate', () => {
  const app = buildApp(pool);

  it('starts empty', async () => {
    expect(await getRate(app)).toEqual({ rate: null, acceptsManualRate: true });
  });

  it('saves the last rate typed, with its date', async () => {
    await put(app, { vesPerUsd: '900' });
    const response = await put(app, { vesPerUsd: '949.2226' });
    expect(response.status).toBe(200);
    const saved = exchangeRateResponseSchema.parse(response.body);
    expect(saved.rate).toMatchObject({ vesPerUsd: '949.22260000', source: 'manual' });
    expect(Date.now() - Date.parse(saved.rate?.effectiveAt ?? '')).toBeLessThan(60_000);
    expect(await getRate(app)).toEqual(saved);
  });

  it('never expires by itself', async () => {
    await saveRate(48 * HOUR, 'manual');
    expect((await getRate(app)).rate?.vesPerUsd).toBe('900.00000000');
  });

  it.each([{}, { vesPerUsd: 0 }, { vesPerUsd: '0' }, { vesPerUsd: '949,22' }])(
    'rejects %j',
    async (body) => {
      expect((await put(app, body)).status).toBe(400);
    },
  );
});

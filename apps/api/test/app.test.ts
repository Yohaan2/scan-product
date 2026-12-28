import { apiErrorSchema } from '@product-scan/shared';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createPool } from '../src/db/client.ts';
import { TEST_DATABASE_URL } from './database-url.ts';
import { buildApp, buildProduct } from './helpers.ts';

const ACCESS_KEY = 'una-clave-larga';

const pool = createPool(TEST_DATABASE_URL);
const app = buildApp(pool);

afterAll(async () => {
  await pool.end();
});

const errorCode = (response: request.Response): string =>
  apiErrorSchema.parse(response.body).error.code;

describe('health', () => {
  it('answers without a key when the database works', async () => {
    const response = await request(buildApp(pool, { accessKey: ACCESS_KEY })).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('fails when the database does not answer', async () => {
    const brokenPool = createPool('postgres://postgres:postgres@localhost:1/none');
    const response = await request(buildApp(brokenPool)).get('/api/health');
    expect(response.status).toBe(503);
    expect(errorCode(response)).toBe('database_unavailable');
    await brokenPool.end();
  });
});

describe('access key', () => {
  const protectedApp = buildApp(pool, { accessKey: ACCESS_KEY });
  const post = () => request(protectedApp).post('/api/sync').send({ cursor: 0, changes: [] });

  it('lets in only the right key', async () => {
    expect((await post().set('X-App-Key', ACCESS_KEY)).status).toBe(200);
  });

  it.each([undefined, '', 'una-clave-largo', `${ACCESS_KEY}x`])('rejects %j', async (key) => {
    const response = await (key === undefined ? post() : post().set('X-App-Key', key));
    expect(response.status).toBe(401);
    expect(errorCode(response)).toBe('invalid_access_key');
  });

  it('also protects addresses that do not exist', async () => {
    expect((await request(protectedApp).get('/api/other')).status).toBe(401);
  });
});

describe('errors', () => {
  const send = (body: string) =>
    request(app).post('/api/sync').set('Content-Type', 'application/json').send(body);

  it.each([
    ['broken JSON', '{', 400, 'invalid_json'],
    ['no cursor', '{"changes":[]}', 400, 'invalid_request'],
    ['no body', '', 400, 'invalid_request'],
    ['a huge body', JSON.stringify({ x: 'a'.repeat(1_100_000) }), 413, 'payload_too_large'],
    [
      'an invalid product',
      JSON.stringify({ cursor: 0, changes: [buildProduct({ name: '' })] }),
      400,
      'invalid_request',
    ],
  ])('answers %s with a clear code', async (_case, body, status, code) => {
    const response = await send(body);
    expect(response.status).toBe(status);
    expect(errorCode(response)).toBe(code);
  });

  it('says which field is wrong', async () => {
    const response = await send(
      JSON.stringify({ cursor: 0, changes: [buildProduct({ name: '' })] }),
    );
    expect(apiErrorSchema.parse(response.body).error.message).toBe(
      'Datos no válidos en changes.0.name: Escribe el nombre',
    );
  });

  it('answers unknown addresses with a 404', async () => {
    const response = await request(app).get('/api/other');
    expect(response.status).toBe(404);
    expect(errorCode(response)).toBe('not_found');
  });

  it('does not reveal internal details', async () => {
    const brokenPool = createPool('postgres://postgres:postgres@localhost:1/none');
    const response = await request(buildApp(brokenPool))
      .post('/api/sync')
      .send({ cursor: 0, changes: [] });
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'internal_error', message: 'Algo salió mal en el servidor' },
    });
    await brokenPool.end();
  });
});

describe('protection', () => {
  it('limits the number of requests', async () => {
    const limitedApp = buildApp(pool, { rateLimitPerMinute: 2 });
    const get = () => request(limitedApp).get('/api/health');
    await get();
    await get();
    const response = await get();
    expect(response.status).toBe(429);
    expect(errorCode(response)).toBe('too_many_requests');
  });

  it('sends security headers and forbids caching', async () => {
    const { headers } = await request(app).get('/api/health');
    expect(headers).toMatchObject({
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    expect(headers).not.toHaveProperty('x-powered-by');
  });
});

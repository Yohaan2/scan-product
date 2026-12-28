import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { createHttpRateProvider } from './http-rate-provider.ts';

/** A real answer of DolarApi, from 28/12/2026. */
const ANSWER = {
  moneda: 'USD',
  fuente: 'oficial',
  nombre: 'Dólar',
  compra: null,
  venta: null,
  promedio: 949.2226,
  fechaActualizacion: '2026-12-28T00:00:00-04:00',
};

let server: Server | undefined;

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

async function fetchFrom(listener: RequestListener) {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, '127.0.0.1', resolve));
  const { port } = started.address() as AddressInfo;
  const url = `http://127.0.0.1:${String(port)}`;
  return createHttpRateProvider({ url, timeoutMs: 200 }).fetchRate();
}

const answering =
  (body: string, status = 200): RequestListener =>
  (_req, res) => {
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(body);
  };

describe('createHttpRateProvider', () => {
  it('reads the official rate and turns its date into UTC', async () => {
    expect(await fetchFrom(answering(JSON.stringify(ANSWER)))).toEqual({
      vesPerUsd: '949.22260000',
      effectiveAt: '2026-12-28T04:00:00.000Z',
    });
  });

  it.each([
    ['no rate', { ...ANSWER, promedio: null }],
    ['a rate of zero', { ...ANSWER, promedio: 0 }],
    ['a negative rate', { ...ANSWER, promedio: -1 }],
    ['another currency', { ...ANSWER, moneda: 'EUR' }],
    ['the parallel rate', { ...ANSWER, fuente: 'paralelo' }],
    ['an invalid date', { ...ANSWER, fechaActualizacion: 'hoy' }],
    ['another shape', [ANSWER]],
  ])('rejects %s', async (_case, body) => {
    await expect(fetchFrom(answering(JSON.stringify(body)))).rejects.toThrow();
  });

  it('rejects an error, even with a valid body', async () => {
    await expect(fetchFrom(answering(JSON.stringify(ANSWER), 500))).rejects.toThrow('500');
  });

  it('rejects something that is not JSON', async () => {
    await expect(fetchFrom(answering('<html>'))).rejects.toThrow();
  });

  it('does not wait forever', async () => {
    await expect(fetchFrom(() => undefined)).rejects.toThrow('timeout');
  });
});

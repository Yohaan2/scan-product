import { describe, expect, it } from 'vitest';
import { loadConfig } from './env.ts';

const DATABASE_URL = 'postgres://user:secret@localhost/db';

describe('loadConfig', () => {
  it('only needs the database', () => {
    expect(loadConfig({ DATABASE_URL })).toEqual({
      isProduction: false,
      databaseUrl: DATABASE_URL,
      port: 3000,
      accessKey: null,
      rateProvider: 'http',
      trustProxyHops: 0,
      rateLimitPerMinute: 300,
      logLevel: 'info',
    });
  });

  it('takes an empty access key as no key', () => {
    expect(loadConfig({ DATABASE_URL, APP_ACCESS_KEY: '' }).accessKey).toBeNull();
  });

  it.each([
    ['DATABASE_URL', undefined],
    ['DATABASE_URL', 'mysql://localhost/db'],
    ['PORT', 'abc'],
    ['APP_ACCESS_KEY', 'corta'],
    ['APP_ACCESS_KEY', 'contraseña-larga'],
    ['TRUST_PROXY_HOPS', '-1'],
    ['EXCHANGE_RATE_PROVIDER', 'otro'],
  ])('rejects %s=%s and names it', (name, value) => {
    expect(() => loadConfig({ DATABASE_URL, [name]: value })).toThrow(name);
  });

  it('never shows the values', () => {
    expect(() => loadConfig({ DATABASE_URL: 'mysql://secret', PORT: 'x' })).toThrow(
      /^(?!.*secret)/s,
    );
  });
});

import { ACCESS_KEY_PATTERN } from '@product-scan/shared';
import { z } from 'zod';
import type { RateProviderKind } from '../modules/exchange-rate/providers/create-rate-provider.ts';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, error: 'must be a postgres:// URL' }),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  EXCHANGE_RATE_PROVIDER: z.enum(['manual', 'http']).default('http'),
  APP_ACCESS_KEY: z
    .string()
    .refine(
      (key) => key === '' || ACCESS_KEY_PATTERN.test(key),
      'must have at least 12 characters, without spaces or accents',
    )
    .default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(300),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
});

export interface Config {
  isProduction: boolean;
  databaseUrl: string;
  port: number;
  /** Null when the API does not ask for a key. */
  accessKey: string | null;
  rateProvider: RateProviderKind;
  trustProxyHops: number;
  rateLimitPerMinute: number;
  logLevel: string;
}

/** Throws with every problem at once. It never includes the values, which may be secret. */
export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid environment variables:\n${problems.join('\n')}`);
  }

  const values = result.data;
  return {
    isProduction: values.NODE_ENV === 'production',
    databaseUrl: values.DATABASE_URL,
    port: values.PORT,
    accessKey: values.APP_ACCESS_KEY === '' ? null : values.APP_ACCESS_KEY,
    rateProvider: values.EXCHANGE_RATE_PROVIDER,
    trustProxyHops: values.TRUST_PROXY_HOPS,
    rateLimitPerMinute: values.RATE_LIMIT_PER_MINUTE,
    logLevel: values.LOG_LEVEL,
  };
}

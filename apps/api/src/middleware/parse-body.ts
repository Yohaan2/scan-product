import type { z } from 'zod';
import { HttpError } from './http-error.ts';

/** Input problems become a 400. Any other Zod error is a bug of ours and stays a 500. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.output<T> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  const field = issue?.path.join('.') ?? '';
  throw new HttpError(
    400,
    'invalid_request',
    `Datos no válidos${field === '' ? '' : ` en ${field}`}: ${issue?.message ?? ''}`,
  );
}

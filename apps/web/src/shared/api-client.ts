import { ACCESS_KEY_HEADER, apiErrorSchema } from '@product-scan/shared';
import type { z } from 'zod';
import { getMeta } from '../db/meta-repository.ts';

const TIMEOUT_MS = 15_000;

/** What a proxy answers when it cannot reach the API. */
const UNREACHABLE_STATUSES = [502, 503, 504];

export type RequestFailure = 'offline' | 'unauthorized' | 'error';

export class RequestError extends Error {
  readonly failure: RequestFailure;

  constructor(failure: RequestFailure, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RequestError';
    this.failure = failure;
  }
}

interface RequestOptions<T extends z.ZodType> {
  method: 'GET' | 'POST' | 'PUT';
  path: `/api/${string}`;
  body?: unknown;
  responseSchema: T;
}

export async function requestApi<T extends z.ZodType>(
  options: RequestOptions<T>,
): Promise<z.output<T>> {
  const { method, path, body, responseSchema } = options;
  const headers = new Headers();
  const accessKey = await getMeta('accessKey');
  if (accessKey !== undefined && accessKey !== '') headers.set(ACCESS_KEY_HEADER, accessKey);
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  let content: unknown;
  try {
    response = await fetch(path, {
      method,
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    // Reading can fail too, when the connection is lost halfway.
    content = parseJson(await response.text());
  } catch (error) {
    throw new RequestError('offline', 'The API did not answer', { cause: error });
  }

  if (!response.ok) throw toRequestError(response.status, content);
  const result = responseSchema.safeParse(content);
  if (!result.success) {
    throw new RequestError('error', 'Unexpected answer', { cause: result.error });
  }
  return result.data;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function toRequestError(status: number, content: unknown): RequestError {
  const parsed = apiErrorSchema.safeParse(content);
  const message = parsed.success ? parsed.data.error.message : `HTTP ${String(status)}`;
  if (status === 401) return new RequestError('unauthorized', message);
  return new RequestError(UNREACHABLE_STATUSES.includes(status) ? 'offline' : 'error', message);
}

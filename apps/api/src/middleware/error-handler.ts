import type { ApiError } from '@product-scan/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { HttpError } from './http-error.ts';

export const notFound: RequestHandler = () => {
  throw new HttpError(404, 'not_found', 'Esta dirección no existe');
};

// Express recognizes error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, message } = toHttpError(error);
  if (status >= 500) req.log.error({ err: error }, 'Request failed');
  res.status(status).json({ error: { code, message } } satisfies ApiError);
};

function toHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;

  switch (getBodyParserErrorType(error)) {
    case 'entity.parse.failed':
      return new HttpError(400, 'invalid_json', 'El contenido no es JSON válido');
    case 'entity.too.large':
      return new HttpError(413, 'payload_too_large', 'La petición es demasiado grande');
    case undefined:
      return new HttpError(500, 'internal_error', 'Algo salió mal en el servidor');
    default:
      return new HttpError(400, 'invalid_request', 'La petición no es válida');
  }
}

/** Express's JSON parser marks its own errors with a `type` and a 4xx status. */
function getBodyParserErrorType(error: unknown): string | undefined {
  if (!(error instanceof Error) || !('type' in error) || !('status' in error)) return undefined;
  const { type, status } = error;
  return typeof type === 'string' && typeof status === 'number' && status < 500 ? type : undefined;
}

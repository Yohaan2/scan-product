import { createHash, timingSafeEqual } from 'node:crypto';
import { ACCESS_KEY_HEADER } from '@product-scan/shared';
import type { RequestHandler } from 'express';
import { HttpError } from './http-error.ts';

const digest = (text: string): Buffer => createHash('sha256').update(text).digest();

/** Compares digests because `timingSafeEqual` needs equal lengths, and a length is a clue too. */
export function requireAccessKey(accessKey: string): RequestHandler {
  const expected = digest(accessKey);
  return (req, _res, next) => {
    if (!timingSafeEqual(digest(req.get(ACCESS_KEY_HEADER) ?? ''), expected)) {
      throw new HttpError(401, 'invalid_access_key', 'La clave de acceso no es correcta');
    }
    next();
  };
}

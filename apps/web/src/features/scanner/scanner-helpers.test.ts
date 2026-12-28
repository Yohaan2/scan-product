import { afterEach, describe, expect, it, vi } from 'vitest';
import { toCameraProblem } from './camera.ts';
import { pickClosestToCenter } from './pick-closest-to-center.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('toCameraProblem', () => {
  it.each([
    ['NotAllowedError', 'denied'],
    ['NotFoundError', 'missing'],
    ['NotReadableError', 'busy'],
    ['TypeError', 'unknown'],
  ])('maps %s to %s', (name, problem) => {
    vi.stubGlobal('isSecureContext', true);
    expect(toCameraProblem(new DOMException('', name))).toBe(problem);
  });

  it('blames the connection when the page is not secure', () => {
    vi.stubGlobal('isSecureContext', false);
    expect(toCameraProblem(new TypeError())).toBe('insecure');
  });
});

describe('pickClosestToCenter', () => {
  it('prefers the barcode in the middle of the image', () => {
    const corner = { boundingBox: { x: 0, y: 0, width: 300, height: 100 } };
    const middle = { boundingBox: { x: 500, y: 300, width: 300, height: 100 } };
    expect(pickClosestToCenter([corner, middle], 1280, 720)).toBe(middle);
    expect(pickClosestToCenter<typeof middle>([], 1280, 720)).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { chooseInstallMethod } from './install-method.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0 Mobile Safari/537.36';

const device = { isInstalled: false, canPrompt: false, userAgent: ANDROID, maxTouchPoints: 5 };

describe('chooseInstallMethod', () => {
  it.each([
    ['nothing once installed', { isInstalled: true, canPrompt: true }, null],
    ['the button when the browser allows it', { canPrompt: true }, 'button'],
    ['the menu on another Android', {}, 'menu'],
    ['Share on an iPhone', { userAgent: IPHONE }, 'ios'],
    ['Share on an iPad', { userAgent: MAC }, 'ios'],
    ['nothing on a Mac', { userAgent: MAC, maxTouchPoints: 0 }, null],
  ] as const)('offers %s', (_case, changes, expected) => {
    expect(chooseInstallMethod({ ...device, ...changes })).toBe(expected);
  });
});

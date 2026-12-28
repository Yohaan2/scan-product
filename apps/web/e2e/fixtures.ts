import { test as base, type BrowserContext } from '@playwright/test';

export interface TestOptions {
  /**
   * `blocked` keeps a test alone with its own phone. All tests share one server, so with `real`
   * each one needs its own names and barcodes.
   */
  api: 'blocked' | 'real';
}

export const test = base.extend<TestOptions>({
  api: ['blocked', { option: true }],
  context: async ({ context, api }, use) => {
    if (api === 'blocked') await disconnect(context);
    await use(context);
  },
});

const API_PATTERN = '**/api/**';

/** Cuts only the API, which is what the app itself notices when the connection is lost. */
export async function disconnect(context: BrowserContext): Promise<void> {
  await context.route(API_PATTERN, (route) => route.abort('internetdisconnected'));
}

export async function reconnect(context: BrowserContext): Promise<void> {
  await context.unroute(API_PATTERN);
}

export { expect } from '@playwright/test';

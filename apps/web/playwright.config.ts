import { defineConfig, devices } from '@playwright/test';
import type { TestOptions } from './e2e/fixtures.ts';

const WEB_URL = 'http://localhost:4173';
const API_URL = 'http://localhost:3100';

export default defineConfig<TestOptions>({
  testDir: './e2e',
  fullyParallel: true,
  // Faster than using every core: WebKit saturates them and everything else waits.
  workers: '40%',
  // Some tests drive two phones from start to end.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    // It would answer before the tests can simulate the server. `pwa.spec.ts` turns it on.
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: [
    {
      command: 'pnpm build && pnpm preview --port 4173 --strictPort',
      url: WEB_URL,
      env: { API_URL },
    },
    {
      command: 'node test/serve-e2e.ts',
      cwd: '../api',
      url: `${API_URL}/api/health`,
    },
  ],
});

import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    ssr: true,
    target: 'node22',
    rolldownOptions: { input: { server: 'src/server.ts', migrate: 'src/db/migrate.ts' } },
  },
  test: {
    include: ['src/**/*.test.ts', 'test/**/*.test.ts'],
    globalSetup: 'test/global-setup.ts',
    // Files run at the same time on one database, so each table is written by a single file.
  },
});

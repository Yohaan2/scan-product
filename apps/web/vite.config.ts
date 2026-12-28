import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };

export default defineConfig(({ mode }) => ({
  // Phones only open the camera over HTTPS, hence the self-signed certificate.
  plugins: [react(), tailwindcss(), mode === 'phone' && basicSsl()],
  // The app always calls `/api`; in production another server does this same job.
  server: { proxy: { '/api': process.env.API_URL ?? 'http://localhost:3000' } },
  define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['fake-indexeddb/auto'],
  },
}));

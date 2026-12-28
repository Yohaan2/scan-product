import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import packageJson from './package.json' with { type: 'json' };

/** Same value as the `background` token. */
const BACKGROUND = '#faf8ff';

const pwa = VitePWA({
  registerType: 'prompt',
  // `app-update.ts` does it.
  injectRegister: false,
  // `globPatterns` already has them.
  includeManifestIcons: false,
  workbox: {
    // The barcode reader is a `.wasm` file, and the default list leaves it out.
    globPatterns: ['**/*.{js,css,html,svg,png,wasm}'],
    navigateFallbackDenylist: [/^\/api\//],
    // The first visit can go offline too, without having to reload.
    clientsClaim: true,
  },
  manifest: {
    id: '/',
    name: 'Product Scan',
    short_name: 'Product Scan',
    description: 'Registra y consulta productos por código de barras, también sin conexión.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
});

export default defineConfig(({ mode }) => ({
  // Phones only open the camera over HTTPS, hence the self-signed certificate.
  plugins: [react(), tailwindcss(), pwa, mode === 'phone' && basicSsl()],
  // The app always calls `/api`; in production another server does this same job.
  server: { proxy: { '/api': process.env.API_URL ?? 'http://localhost:3000' } },
  define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['fake-indexeddb/auto'],
  },
}));

import { randomInt } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { syncResponseSchema } from '@product-scan/shared';
import type { APIRequestContext, Page } from '@playwright/test';
import { useFakeCamera } from './fake-camera.ts';
import { expect, test } from './fixtures.ts';
import { startVersionedServer } from './versioned-server.ts';

test.use({ api: 'real', serviceWorkers: 'allow' });

/** Once it controls the page, everything is already stored in the phone. */
async function waitUntilOffline(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

async function readServerProducts(request: APIRequestContext) {
  const response = await request.post('/api/sync', { data: { cursor: 0, changes: [] } });
  return syncResponseSchema.parse(await response.json()).products;
}

const findUpdateButton = (page: Page) => page.getByRole('button', { name: 'Actualizar' });

test('opens, registers and edits without network, and uploads when it returns', async ({
  page,
  context,
  request,
}) => {
  const name = `Arepa ${String(randomInt(1e9))}`;
  await page.goto('/');
  await waitUntilOffline(page);
  await context.setOffline(true);
  await page.reload();

  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await page.getByRole('link', { name: 'Registrar producto' }).click();
  await page.getByLabel('Código de barras').fill(`T${String(randomInt(1e12))}`);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Precio').pressSequentially('8500');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByRole('link', { name: 'Editar' }).click();
  await page.getByLabel('Precio').pressSequentially('0');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('article')).toContainText('Bs. 850,00');

  // Also on an address that was never visited.
  await page.goto('/ajustes');
  await expect(page.getByText('Sin conexión, 1 por subir').first()).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText('Al día').first()).toBeVisible({ timeout: 15_000 });
  const saved = (await readServerProducts(request)).filter((product) => product.name === name);
  expect(saved).toMatchObject([{ priceCents: 85000 }]);
});

test('scans without network, even if the scanner had never been opened', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === 'webkit', 'No MediaStream in WebKit for Windows');
  await page.goto('/productos');
  await waitUntilOffline(page);
  await context.setOffline(true);

  await useFakeCamera(page, '7501234567893');
  await page.goto('/');
  await expect(page.getByLabel('Código de barras')).toHaveValue('7501234567893');
});

test('offers a new version, but not in the middle of a form', async ({ page }) => {
  const server = await startVersionedServer();
  try {
    await page.goto(`${server.url}/productos`);
    await waitUntilOffline(page);
    const other = await page.context().newPage();
    await other.goto(`${server.url}/productos/nuevo`);
    await other.getByLabel('Nombre').fill('A medias');

    server.publishNewVersion();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(findUpdateButton(page)).toBeVisible({ timeout: 15_000 });

    await Promise.all([page.waitForEvent('load'), findUpdateButton(page).click()]);
    await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
    await expect(findUpdateButton(page)).toBeHidden();

    // The other tab keeps what was being typed, and offers to update on leaving the form.
    await expect(other.getByLabel('Nombre')).toHaveValue('A medias');
    await expect(findUpdateButton(other)).toBeHidden();
    await other.getByRole('link', { name: 'Ajustes' }).click();
    await Promise.all([other.waitForEvent('load'), findUpdateButton(other).click()]);
    await expect(findUpdateButton(other)).toBeHidden();
  } finally {
    server.close();
  }
});

test('explains how to install the app and stops when asked', async ({ page, browserName }) => {
  await page.goto('/productos');
  await page.getByRole('link', { name: 'Cómo instalarla' }).click();
  await expect(
    page.getByText(browserName === 'webkit' ? 'Agregar a inicio' : 'Instalar app'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await page.getByRole('button', { name: 'Ahora no' }).click();
  await expect(page.getByText('Instala la app')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  await expect(page.getByText('Instala la app')).toBeHidden();
});

test('installs with the button when the browser offers it', async ({ page }) => {
  await page.goto('/ajustes');
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    window.dispatchEvent(Object.assign(event, { prompt: () => Promise.resolve() }));
  });
  await page.getByRole('button', { name: 'Instalar en este dispositivo' }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.getByText('Instalar la app')).toBeHidden();
});

test('starts with less than 200 KB of JavaScript', async ({ page }) => {
  const sizes: Promise<number>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') {
      sizes.push(response.body().then((body) => gzipSync(body).length));
    }
  });
  await page.goto('/productos');
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThan(200 * 1024);
});

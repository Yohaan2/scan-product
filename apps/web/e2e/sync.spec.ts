import { randomInt } from 'node:crypto';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { disconnect, expect, reconnect, test } from './fixtures.ts';

test.use({ api: 'real' });

/** Unlike the rest of the server, which every test shares. */
const uniqueName = (name: string) => `${name} ${String(randomInt(1e9))}`;
/** Without a check digit, so that it is stored as it is. */
const uniqueCode = () => `T${String(randomInt(1e12))}`;

interface Phone {
  context: BrowserContext;
  page: Page;
}

async function openPhone(browser: Browser, baseURL: string | undefined): Promise<Phone> {
  const context = await browser.newContext(baseURL === undefined ? {} : { baseURL });
  const page = await context.newPage();
  await page.goto('/productos');
  await expectStatus(page, 'Al día');
  return { context, page };
}

const expectStatus = (page: Page, text: string) =>
  expect(page.locator('a[href="/ajustes"]', { hasText: text })).toBeVisible({ timeout: 10_000 });

async function register(page: Page, code: string, name: string): Promise<void> {
  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await page.getByRole('link', { name: 'Registrar producto' }).click();
  await page.getByLabel('Código de barras').fill(code);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Precio').pressSequentially('8500');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

async function syncNow(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Sincronizar ahora' }).click();
  await expect(page.getByRole('button', { name: 'Sincronizar ahora' })).toBeEnabled();
}

async function search(page: Page, text: string): Promise<void> {
  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await page.getByLabel('Buscar por nombre o código').fill(text);
}

test('shares new products, edits and deletions between two phones', async ({
  browser,
  baseURL,
}) => {
  const first = await openPhone(browser, baseURL);
  const second = await openPhone(browser, baseURL);
  const name = uniqueName('Harina');

  await register(first.page, uniqueCode(), name);
  await expectStatus(first.page, 'Al día');

  await syncNow(second.page);
  await search(second.page, name);
  await second.page.getByRole('link', { name }).click();
  await second.page.getByRole('link', { name: 'Editar' }).click();
  await second.page.getByLabel('Precio').press('Backspace');
  await second.page.getByRole('button', { name: 'Guardar' }).click();
  await expect(second.page.getByRole('article')).toContainText('Bs. 8,50');
  await syncNow(second.page);
  await expectStatus(second.page, 'Al día');

  await syncNow(first.page);
  await search(first.page, name);
  await expect(first.page.getByRole('link', { name })).toContainText('Bs. 8,50');
  await first.page.getByRole('link', { name }).click();
  await first.page.getByRole('button', { name: 'Eliminar' }).click();
  await first.page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();
  await syncNow(first.page);

  await syncNow(second.page);
  await search(second.page, name);
  await expect(second.page.getByText('Ningún producto coincide')).toBeVisible();
});

test('keeps working offline and uploads when the connection returns', async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await openPhone(browser, baseURL);
  const name = uniqueName('Café');
  await disconnect(context);
  await register(page, uniqueCode(), name);
  await expectStatus(page, 'Sin conexión, 1 por subir');

  await reconnect(context);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expectStatus(page, 'Al día');

  const other = await openPhone(browser, baseURL);
  await search(other.page, name);
  await expect(other.page.getByRole('link', { name })).toBeVisible();
});

test('leaves one product when two phones register the same code offline', async ({
  browser,
  baseURL,
}) => {
  const phones = [await openPhone(browser, baseURL), await openPhone(browser, baseURL)] as const;
  const code = uniqueCode();
  for (const [index, { context, page }] of phones.entries()) {
    await disconnect(context);
    await register(page, code, `Teléfono ${String(index + 1)}`);
  }
  for (const { context } of phones) await reconnect(context);
  const [first, second] = phones;

  // The second phone stays on the page of a product whose id is about to change.
  await syncNow(first.page);
  await second.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expectStatus(second.page, 'Al día');
  await expect(second.page.getByRole('heading', { name: 'Teléfono 2' })).toBeVisible();
  await syncNow(first.page);

  for (const { page } of phones) {
    await search(page, code);
    await expect(page.getByRole('link', { name: code })).toHaveCount(1);
    await expect(page.getByRole('link', { name: code })).toContainText('Teléfono 2');
  }
});

test('explains a repeated code and lets it be corrected', async ({ browser, baseURL }) => {
  const first = await openPhone(browser, baseURL);
  const second = await openPhone(browser, baseURL);
  const code = uniqueCode();
  const owner = uniqueName('Dueño');
  const name = uniqueName('Repetido');

  await register(second.page, uniqueCode(), name);
  await syncNow(second.page);
  await disconnect(second.context);
  await register(first.page, code, owner);
  await syncNow(first.page);

  await search(second.page, name);
  await second.page.getByRole('link', { name }).click();
  await second.page.getByRole('link', { name: 'Editar' }).click();
  await second.page.getByLabel('Código de barras').fill(code);
  await second.page.getByRole('button', { name: 'Guardar' }).click();
  await reconnect(second.context);
  await syncNow(second.page);

  await expectStatus(second.page, '1 código repetido por corregir');
  await second.page.getByRole('link', { name }).click();
  await expect(second.page.getByText(`ya es de «${owner}»`)).toBeVisible();
  await second.page.getByRole('link', { name: 'Corregir código' }).click();
  await second.page.getByLabel('Código de barras').fill(uniqueCode());
  await second.page.getByRole('button', { name: 'Guardar' }).click();
  await expectStatus(second.page, 'Al día');
});

test('asks for the access key once and remembers it', async ({ page, context }) => {
  const key = 'clave-de-prueba';
  await context.route('**/api/**', async (route) => {
    if (route.request().headers()['x-app-key'] === key) await route.fallback();
    else {
      const error = { code: 'invalid_access_key', message: 'La clave no es correcta' };
      await route.fulfill({ status: 401, json: { error } });
    }
  });

  await page.goto('/productos');
  await expectStatus(page, 'Falta la clave de acceso');
  await page.getByRole('link', { name: 'Escribir la clave' }).click();
  const field = page.getByLabel('Clave de acceso');
  const save = page.getByRole('button', { name: 'Guardar clave' });

  await field.fill('corta');
  await save.click();
  await expect(page.getByText('al menos 12 caracteres')).toBeVisible();
  await field.fill('clave-equivocada');
  await save.click();
  await expect(page.getByText('La clave no es correcta')).toBeVisible();
  await field.fill(key);
  await save.click();
  await expect(page.getByRole('status')).toContainText('Clave guardada');
  await expectStatus(page, 'Al día');

  await page.reload();
  await expectStatus(page, 'Al día');
  await expect(field).toHaveValue(key);
});

test('tells a new phone without connection that it needs internet once', async ({
  page,
  context,
}) => {
  await disconnect(context);
  await page.goto('/');
  await expect(page.getByText('Este teléfono aún no tiene los productos')).toBeVisible();
  await reconnect(context);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByText('Este teléfono aún no tiene los productos')).toBeHidden();
});

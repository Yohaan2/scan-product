import type { Page } from '@playwright/test';
import { disconnect, expect, test } from './fixtures.ts';

const HOUR_MS = 60 * 60_000;

async function registerFor100Bolivars(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Productos', exact: true }).click();
  await page.getByRole('link', { name: 'Registrar producto' }).click();
  await page.getByLabel('Código de barras').fill('QUESO-1');
  await page.getByLabel('Nombre').fill('Queso');
  await page.getByLabel('Precio').pressSequentially('10000');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('article')).toContainText('Bs. 100,00');
}

/** Answers like a server that gets the rate by itself. */
async function serveAutomaticRate(page: Page, hoursAgo: number): Promise<void> {
  const date = new Date(Date.now() - hoursAgo * HOUR_MS).toISOString();
  const rate = {
    vesPerUsd: '949.22260000',
    source: 'test',
    effectiveAt: date,
    fetchedAt: date,
  };
  await page.route('**/api/exchange-rate', (route) =>
    route.fulfill({ json: { rate, acceptsManualRate: false } }),
  );
}

test('shows only bolivars while there is no rate', async ({ page }) => {
  await page.goto('/ajustes');
  await expect(page.getByText('Todavía no hay tasa')).toBeVisible();
  await registerFor100Bolivars(page);
  await expect(page.getByRole('article')).not.toContainText('$');
});

test('highlights a rate from more than a day ago', async ({ page }) => {
  await serveAutomaticRate(page, 1);
  await page.goto('/ajustes');
  await expect(page.getByText('se actualiza sola')).toBeVisible();
  await expect(page.getByLabel('Nueva tasa')).toBeHidden();
  await registerFor100Bolivars(page);
  await expect(page.getByRole('article')).toContainText('$ 0,11');
  await expect(page.getByText(/^Tasa del \d\d\/\d\d$/)).not.toHaveClass(/bg-warning/);

  await serveAutomaticRate(page, 25);
  await page.reload();
  await expect(page.getByText(/^Tasa del \d\d\/\d\d$/)).toHaveClass(/bg-warning/);
});

test.describe('with the server', () => {
  test.use({ api: 'real' });

  // Every test shares the rate of the server, so this is the only one that writes it.
  test('saves a manual rate and keeps converting offline', async ({ page, context }) => {
    await page.goto('/ajustes');
    const field = page.getByLabel('Nueva tasa');
    const save = page.getByRole('button', { name: 'Guardar tasa' });

    await field.fill('1.104');
    await save.click();
    await expect(page.getByText('con coma para los decimales')).toBeVisible();
    await field.fill('949,2226');
    await save.click();
    await expect(page.getByRole('status')).toContainText('Tasa guardada');
    await expect(page.getByText('Bs. 949,2226')).toBeVisible();

    await disconnect(context);
    await field.fill('950');
    await save.click();
    await expect(page.getByText('solo se puede cambiar con internet')).toBeVisible();
    await registerFor100Bolivars(page);
    await expect(page.getByRole('article')).toContainText('$ 0,11');
    await expect(page.getByRole('article')).toContainText(/Tasa del \d\d\/\d\d/);
  });
});

import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

async function registerWithoutBarcode(page: Page, name: string, price: string): Promise<void> {
  await page.goto('/productos/nuevo?sinCodigo=1');
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Precio').pressSequentially(price);
  await page.getByText('Por kilo').click();
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

test('registers an unknown code and then opens it by either form of the code', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Escribir código' }).click();
  await page.getByLabel('Número bajo las barras').fill('036000291452');
  await page.getByRole('button', { name: 'Buscar' }).click();

  await expect(page.getByRole('heading', { name: 'Registrar producto' })).toBeVisible();
  await expect(page.getByLabel('Código de barras')).toHaveValue('0036000291452');
  await page.getByLabel('Nombre').fill('Pañuelos');
  await page.getByLabel('Precio').pressSequentially('125050');
  await expect(page.getByLabel('Precio')).toHaveValue('1.250,50');
  await page.getByRole('button', { name: 'Guardar y escanear otro' }).click();
  await expect(page.getByRole('status')).toContainText('Guardado: Pañuelos');

  await page.getByRole('button', { name: 'Escribir código' }).click();
  await page.getByLabel('Número bajo las barras').fill('0036000291452');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('heading', { name: 'Pañuelos' })).toBeVisible();
  await expect(page.getByText('Bs. 1.250,50')).toBeVisible();
});

test('edits and deletes a product, also after reloading', async ({ page }) => {
  await registerWithoutBarcode(page, 'Tomate', '8500');

  await page.getByRole('link', { name: 'Editar' }).click();
  await page.getByLabel('Precio').press('Backspace');
  await expect(page.getByLabel('Precio')).toHaveValue('8,50');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('article')).toContainText('Bs. 8,50');

  await page.reload();
  await expect(page.getByRole('article')).toContainText('Bs. 8,50');

  await page.getByRole('button', { name: 'Eliminar' }).click();
  const cancel = page.getByRole('dialog').getByRole('button', { name: 'Cancelar' });
  await expect(cancel).toBeFocused();
  await cancel.click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Eliminar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Aún no hay productos')).toBeVisible();
});

test('finds products without barcode ignoring accents and keeps the search on return', async ({
  page,
}) => {
  await registerWithoutBarcode(page, 'Ají dulce', '4000');
  await registerWithoutBarcode(page, 'Tomate', '8500');

  await page.getByRole('link', { name: 'Escanear', exact: true }).click();
  await page.getByRole('link', { name: 'Sin código' }).click();
  await page.getByLabel('Buscar por nombre').pressSequentially('AJI');
  await expect(page.getByRole('link', { name: /Tomate/ })).toBeHidden();
  await page.getByRole('link', { name: /Ají dulce/ }).click();
  await expect(page.getByRole('article')).toContainText('por kg');

  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByLabel('Buscar por nombre')).toHaveValue('AJI');
  await expect(page.getByRole('link', { name: /Ají dulce/ })).toBeVisible();
});

test('explains what is missing, a repeated code and a repeated name', async ({ page }) => {
  await registerWithoutBarcode(page, 'Tomate', '8500');

  await page.goto('/productos/nuevo?codigo=7501234567890');
  await expect(page.getByText('el último dígito no coincide')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Escribe el nombre')).toBeVisible();
  await expect(page.getByText('Escribe un precio válido')).toBeVisible();
  await expect(page.getByLabel('Nombre')).toBeFocused();

  await page.getByLabel('Nombre').fill('tomáte');
  await page.getByLabel('Precio').pressSequentially('100');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('article')).toContainText('7501234567890');

  await page.goto('/productos/nuevo?codigo=7501234567890');
  await page.getByLabel('Nombre').fill('Tomate');
  await page.getByLabel('Precio').pressSequentially('100');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Ese código ya es de «tomáte»')).toBeVisible();

  await page.getByLabel('Este producto no tiene código').check();
  await expect(page.getByText('Ya existe un producto sin código con ese nombre')).toBeVisible();
});

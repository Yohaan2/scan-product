import { expect, test } from './fixtures.ts';
import {
  countOpenTracks,
  useBrokenCamera,
  useFakeCamera,
  useNativeDetector,
} from './fake-camera.ts';

const UPC_A = '0036000291452';

test.describe('with a camera', () => {
  // Playwright's WebKit has no MediaStream on Windows. Safari is checked by hand on an iPhone.
  test.skip(({ browserName }) => browserName === 'webkit');

  test('registers a new barcode from the camera and opens it the next time', async ({ page }) => {
    const externalRequests: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.hostname !== 'localhost') {
        externalRequests.push(request.url());
      }
    });
    await useFakeCamera(page, UPC_A);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Registrar producto' })).toBeVisible();
    await expect(page.getByLabel('Código de barras')).toHaveValue(UPC_A);
    await page.getByLabel('Nombre').fill('Pañuelos');
    await page.getByLabel('Precio').pressSequentially('125050');
    await page.getByRole('button', { name: 'Guardar y escanear otro' }).click();

    await expect(page.getByRole('heading', { name: 'Pañuelos' })).toBeVisible();
    expect(externalRequests).toEqual([]);
  });

  test('finds the same product when the native detector gives 12 digits or a UPC-E', async ({
    page,
  }) => {
    await page.goto('/productos/nuevo?codigo=0042100005264');
    await page.getByLabel('Nombre').fill('Refresco');
    await page.getByLabel('Precio').pressSequentially('100');
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Refresco' })).toBeVisible();

    await useFakeCamera(page, UPC_A);
    await useNativeDetector(page, { rawValue: '04252614', format: 'upc_e' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Refresco' })).toBeVisible();

    await useNativeDetector(page, { rawValue: '042100005264', format: 'upc_a' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Refresco' })).toBeVisible();
  });

  test('scans from the form without losing what was typed', async ({ page }) => {
    await useFakeCamera(page, UPC_A);
    await page.goto('/productos/nuevo');
    await page.getByLabel('Nombre').fill('Pañuelos');
    await page.getByRole('button', { name: 'Escanear', exact: true }).click();

    await expect(page.getByLabel('Código de barras')).toHaveValue(UPC_A);
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.getByLabel('Nombre')).toHaveValue('Pañuelos');
    await expect.poll(() => countOpenTracks(page)).toBe(0);
  });

  test('shows the result without waiting for a camera that is slow to turn off', async ({
    page,
  }) => {
    await useFakeCamera(page, UPC_A);
    await page.addInitScript(() => {
      // eslint-disable-next-line @typescript-eslint/unbound-method -- called below with its track
      const stop = MediaStreamTrack.prototype.stop;
      MediaStreamTrack.prototype.stop = function () {
        const isResultVisible = document.querySelector('form') !== null;
        Object.assign(window, { wasResultVisible: isResultVisible });
        stop.call(this);
      };
    });
    await page.goto('/');

    await expect(page.getByLabel('Código de barras')).toHaveValue(UPC_A);
    await expect.poll(() => countOpenTracks(page)).toBe(0);
    expect(await page.evaluate(() => 'wasResultVisible' in window && window.wasResultVisible)).toBe(
      true,
    );
  });

  test('turns the camera off in the background and when leaving', async ({ page }) => {
    await useFakeCamera(page, UPC_A);
    // A detector that never finds anything keeps the camera on.
    await useNativeDetector(page, { rawValue: '', format: 'qr_code' });
    await page.goto('/');
    await expect(page.getByText('Centra el código en el marco')).toBeVisible();
    expect(await countOpenTracks(page)).toBe(1);

    const setVisibility = (state: string) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { value, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, state);
    await setVisibility('hidden');
    await expect.poll(() => countOpenTracks(page)).toBe(0);
    await setVisibility('visible');
    await expect.poll(() => countOpenTracks(page)).toBe(1);

    await page.getByRole('link', { name: 'Productos' }).click();
    await expect.poll(() => countOpenTracks(page)).toBe(0);
  });
});

for (const [errorName, message] of [
  ['NotAllowedError', 'La cámara no tiene permiso'],
  ['NotFoundError', 'No se encontró ninguna cámara'],
  ['NotReadableError', 'La cámara está ocupada'],
] as const) {
  test(`explains ${errorName} and offers to type the code`, async ({ page }) => {
    await useBrokenCamera(page, errorName);
    await page.goto('/');
    await expect(page.getByText(message)).toBeVisible();
    await page.getByRole('button', { name: 'Escribir el código' }).click();
    await page.getByLabel('Número bajo las barras').fill('036000291452');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByLabel('Código de barras')).toHaveValue(UPC_A);
  });
}

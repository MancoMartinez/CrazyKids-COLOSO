import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const offline = process.argv.includes('--offline');
const base = offline
  ? pathToFileURL(`${process.cwd()}/dist-single/index.html`).href
  : process.env.CK_TEST_URL || 'http://127.0.0.1:5274';
const remoteRequests = [];
if (offline) {
  await page.context().setOffline(true);
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) remoteRequests.push(req.url());
  });
}
const route = async (path) => {
  await page.goto(`${base}#/${path}`);
  await page.locator('h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(path.startsWith('propuesta') ? '.cinema-route' : '.demo-content')).toHaveCSS(
    'opacity',
    '1',
  );
};
try {
  for (const chapter of [
    'inicio',
    'mercado',
    'base',
    'sistema',
    'circuito',
    'equipo',
    'ruta',
    'impacto',
    'decision',
    'fuentes',
  ]) {
    await route(`propuesta/${chapter}`);
    await page.screenshot({ path: `test-results/deck-${chapter}.png`, fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow, `${chapter} overflows at desktop`).toBe(false);
  }
  await route('propuesta/impacto');
  await expect(page.getByTestId('impact-net')).toHaveText(/850.000/);
  await page.getByLabel('Aumento de cierre supuesto').fill('5');
  await expect(page.getByTestId('impact-net')).toHaveText(/1.450.000/);
  await route('demo/overview');
  await page.evaluate(() => {
    localStorage.removeItem('ck-demo-v1');
    localStorage.removeItem('crazykids-experience-v2');
  });
  await page.reload();
  await page.screenshot({ path: 'test-results/demo-overview-start.png', fullPage: true });
  await route('demo/inbox');
  await page.getByRole('button', { name: 'Completar perfil', exact: true }).click();
  await page.getByRole('button', { name: 'Compartir catálogo', exact: true }).click();
  await page.screenshot({ path: 'test-results/demo-inbox.png', fullPage: true });
  await page.getByRole('button', { name: 'Abrir catálogo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enviar pedido', exact: true })).toBeDisabled();
  await page.getByLabel('CK-1042 Blanco talla 2', { exact: true }).fill('1');
  await expect(page.getByText('Completa 5 unidades de CK-1042')).toBeVisible();
  await page.getByRole('button', { name: 'Cargar curva mínima' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText(/69.000/);
  await page.screenshot({ path: 'test-results/demo-catalog.png', fullPage: true });
  await page.getByRole('button', { name: 'Enviar pedido', exact: true }).click();
  await page.getByRole('button', { name: 'Enviar cotización', exact: true }).click();
  await page.getByRole('button', { name: 'Simular 48 h sin respuesta' }).click();
  await page.getByRole('button', { name: 'Simular recordatorio', exact: true }).click();
  await page.screenshot({ path: 'test-results/demo-orders.png', fullPage: true });
  await page.getByRole('button', { name: 'Confirmar pedido', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Registrar pago', exact: true })).toBeDisabled();
  await page.getByLabel('Verifiqué el ingreso').check();
  await page.getByRole('button', { name: 'Registrar pago', exact: true }).click();
  await page.getByRole('button', { name: 'Abrir despacho' }).click();
  await page.getByRole('button', { name: 'Iniciar preparación', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Registrar despacho', exact: true })).toBeDisabled();
  await page.locator('.packing-line input').check();
  await page.getByRole('button', { name: 'Registrar despacho', exact: true }).click();
  await page.screenshot({ path: 'test-results/demo-logistics.png', fullPage: true });
  await page.getByRole('button', { name: 'Confirmar entrega', exact: true }).click();
  await page.getByRole('button', { name: 'Explorar recompra' }).click();
  await page.getByRole('button', { name: 'Simular día 30' }).click();
  await page.screenshot({ path: 'test-results/demo-retention.png', fullPage: true });
  await page.getByRole('button', { name: 'Repetir pedido', exact: true }).click();
  await route('demo/reports');
  await expect(page.locator('.stat').first()).toContainText('69.000');
  await page.screenshot({ path: 'test-results/demo-reports.png', fullPage: true });
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ck-demo-v1')).step)).toBe(10);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar pedidos' }).click();
  expect((await download).suggestedFilename()).toBe('CrazyKids-demo-pedidos.csv');
  await route('demo/management');
  await page.getByRole('button', { name: 'Camilo Asesor de ejemplo' }).click();
  await page.getByLabel('Precio CK-1042').fill('12500');
  await page.locator('tr').filter({ hasText: 'CK-1042' }).getByRole('button', { name: 'Guardar' }).click();
  await page.getByLabel('Probabilidad supuesta de cierre').fill('50');
  await page.screenshot({ path: 'test-results/demo-management.png', fullPage: true });
  await route('demo/catalog');
  await expect(page.getByTestId('cart-total')).toHaveText(/69.000/);
  await route('demo/integrations');
  await page.getByRole('button', { name: 'Simular reserva', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Inventario actualizado' })).toBeDisabled();
  await page.getByLabel('Software contable').selectOption('ERP de ejemplo');
  await page.getByRole('button', { name: 'Simular borrador contable' }).click();
  await expect(page.getByText('DEMO-F2048', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/demo-integrations.png', fullPage: true });
  await route('demo/overview');
  await page.screenshot({ path: 'test-results/demo-overview-complete.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    'propuesta/inicio',
    'propuesta/mercado',
    'propuesta/base',
    'propuesta/sistema',
    'propuesta/equipo',
    'propuesta/ruta',
    'propuesta/impacto',
    'propuesta/decision',
    'propuesta/fuentes',
    'demo/overview',
    'demo/inbox',
    'demo/catalog',
    'demo/orders',
    'demo/logistics',
    'demo/retention',
    'demo/reports',
    'demo/management',
    'demo/integrations',
  ]) {
    await route(path);
    await page.screenshot({ path: `test-results/mobile-${path.replace('/', '-')}.png`, fullPage: true });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      `${path} overflows at mobile`,
    ).toBe(false);
  }
  expect(errors).toEqual([]);
  await page.getByRole('button', { name: 'Reiniciar demo', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Reiniciar demo', exact: true }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('ck-demo-v1')).step)).toBe(0);
  if (offline) {
    expect(remoteRequests).toEqual([]);
    console.log('OFFLINE PASS: the standalone file works from disk with no HTTP requests.');
  }
  console.log(
    'PASS: 10 chapters, full sale, validations, reminder, dispatch, repeat, persistence, CSV, reassignment, prices, forecast, inventory, accounting, reset, 18 mobile routes, zero browser errors.',
  );
} finally {
  await browser.close();
}

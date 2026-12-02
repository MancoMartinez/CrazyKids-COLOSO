import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('test-results/operations', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const base = 'http://127.0.0.1:5274/#/demo/operations';
const shot = async (name, width = 1440, height = 1000) => {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `test-results/operations/${name}.png`, fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} overflow`);
};
const enter = async (name) => {
  await page.goto(base);
  await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
};
try {
  await page.goto(base);
  await shot('access');
  await enter('Ventas');
  await page.getByRole('button', { name: 'Nuevo pedido', exact: true }).last().click();
  await page.getByRole('button', { name: 'Guardar para revisión' }).click();
  await expect(page.getByRole('alert')).toContainText('Escribe el cliente');
  await page.getByRole('button', { name: 'Cargar ejemplo 7043' }).click();
  await shot('sales-form');
  await shot('sales-mobile', 390, 844);
  await page.getByRole('button', { name: 'Guardar para revisión' }).click();
  await page.getByRole('button', { name: 'Ver pedido 0625' }).click();
  await expect(page.getByRole('heading', { name: 'Pedido 0625', exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.print = () => {
      window.__printHTML = document.querySelector('.work-print-layer').outerHTML;
    };
  });
  await page.getByRole('button', { name: 'Imprimir / guardar PDF' }).click();
  assert.ok(await page.evaluate(() => window.__printHTML.includes('X6312')));
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', window.__printHTML);
    document.body.classList.add('work-printing');
  });
  await page.pdf({ path: 'test-results/operations/pedido-0625.pdf', format: 'A4', printBackground: true });
  await page.evaluate(() => {
    document.body.classList.remove('work-printing');
    document.querySelector('.work-print-layer').remove();
  });
  await page.goto(`${base}/warehouse`);
  await expect(page.getByRole('heading', { name: 'Esta área corresponde a otro perfil' })).toBeVisible();
  await enter('Bodega');
  await page.goto('http://127.0.0.1:5274/#/demo/orders');
  await expect(page.getByRole('heading', { name: 'Repartir prendas por referencia', exact: true })).toBeVisible();
  assert.match(page.url(), /operations\/warehouse/);
  assert.equal(await page.getByRole('button', { name: /Pedido 0625 / }).count(), 0);
  await enter('Ventas');
  await page.getByRole('button', { name: 'Revisión y envío' }).click();
  await shot('sales-review-table');
  await page.getByRole('button', { name: /Revisar pedido 0625 referencia X6311/ }).click();
  await shot('admin-review');
  await shot('admin-mobile', 390, 844);
  await page.getByRole('button', { name: 'Enviar a Bodega' }).click();
  await expect(page.getByText('Bodega ya tiene la lista de prendas y el destino.')).toBeVisible();
  await enter('Bodega');
  await page.goto(`${base}/warehouse/tasks/0625`);
  await shot('warehouse-tablet', 1024, 900);
  await shot('warehouse-mobile', 390, 844);
  assert.equal(await page.getByText('Valor unitario', { exact: true }).count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Pedidos recibidos', exact: true }).count(), 0);
  await page.getByRole('button', { name: 'Cambiar ubicación' }).click();
  await page.getByRole('textbox', { name: 'Ubicación de la referencia' }).fill('A-07 · Nivel 2');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  for (const size of ['2', '4', '6', '8', '10', '12', '14', '16'])
    await page.getByRole('spinbutton', { name: `Empacadas talla ${size}`, exact: true }).fill('2');
  await page.getByRole('button', { name: /X6312 Camiseta niño/ }).click();
  for (const size of ['2', '4', '6', '8', '10', '12', '14', '16'])
    await page.getByRole('spinbutton', { name: `Empacadas talla ${size}`, exact: true }).fill('1');
  await page.getByRole('button', { name: 'Reportar faltante o novedad' }).click();
  await page.getByLabel('Describe qué necesita revisión').fill('Revisar bolsa');
  await page.getByRole('button', { name: 'Reportar a Ventas' }).click();
  await page.getByRole('checkbox', { name: 'Verifiqué el destinatario y el contenido de los paquetes' }).check();
  await expect(page.getByRole('button', { name: 'Confirmar despacho' })).toBeDisabled();
  await page.getByRole('button', { name: 'Marcar novedad resuelta' }).click();
  await page.getByRole('button', { name: 'Confirmar despacho' }).click();
  await expect(page.getByRole('heading', { name: 'Destino del envío', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Destino del envío', exact: true })).toBeVisible();
  await enter('Ventas');
  await expect(page.locator('.wk-table tbody tr').filter({ hasText: '0625' })).toContainText('Despachado');
  assert.deepEqual(errors, []);
  console.log(
    'PASS: profile isolation, form validation, multi-line order, printable PDF, sales review and release, tactile packing, shortage report, stock flow, persistence, responsive views.',
  );
} finally {
  await browser.close();
}

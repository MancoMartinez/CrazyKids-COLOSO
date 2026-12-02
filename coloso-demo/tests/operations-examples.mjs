import { chromium, expect } from '@playwright/test';
import { initialState } from '../src/model.js';
import { initialOperations } from '../src/operationsModel.js';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const old = initialOperations();
delete old.examplesVersion;
delete old.distributionVersion;
old.orders = old.orders.filter((o) => !o.example);
await page.addInitScript(
  (state) => {
    if (!localStorage.getItem('ck-demo-v1')) localStorage.setItem('ck-demo-v1', JSON.stringify(state));
    sessionStorage.setItem('ck-work-role', 'warehouse');
  },
  { ...initialState(), operations: old },
);
try {
  await page.goto('http://127.0.0.1:5274/#/demo/operations/warehouse/tasks');
  await expect(page.getByRole('heading', { name: 'Repartir prendas por referencia' })).toBeVisible();
  await page.getByRole('button', { name: /Orden 872, talla 4:/ }).click();
  await page.getByRole('button', { name: 'Sumar una al empaque seleccionado' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /Orden 872, talla 4: 1 empacadas de 2/ })).toBeVisible();
  await page.getByRole('button', { name: /^S6226 / }).click();
  await expect(page.getByRole('button', { name: /Orden 454, talla 4:/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Orden 465, talla 4:/ })).toBeVisible();
  await page.getByRole('button', { name: /Orden 454, talla 4:/ }).click();
  await page.getByRole('button', { name: 'Sumar una al empaque seleccionado' }).click();
  await expect(page.getByRole('button', { name: /Orden 465, talla 4: 0 empacadas/ })).toBeVisible();
  await page.screenshot({ path: 'test-results/operations/distribution-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/operations/distribution-mobile.png', fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.getByRole('button', { name: 'Despachados', exact: true }).click();
  await page.getByRole('button', { name: 'Ver despacho' }).first().click();
  await expect(page.getByRole('heading', { name: 'Destino del envío' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir del área' }).click();
  await page.getByRole('button', { name: /^Ventas/ }).click();
  await page.getByRole('button', { name: 'Revisión y envío' }).click();
  await page.getByRole('button', { name: 'Abrir pedido de ejemplo' }).click();
  await expect(page.getByRole('button', { name: 'Enviar a Bodega', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Salir del área' }).click();
  await page.getByRole('button', { name: /^Ventas/ }).click();
  await page.getByRole('button', { name: 'Abrir ejemplo editable' }).click();
  await expect(page.getByLabel('Cliente *', { exact: true })).toHaveValue('Intermoda · ejemplo');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/operations/examples-sales-mobile.png', fullPage: true });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: existing demo migration, independent examples for all roles, 7044 worksheet, packing persistence, shipped history, actionable sales handoff.',
  );
} finally {
  await browser.close();
}

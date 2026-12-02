import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const b = await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
const base = 'http://127.0.0.1:5274/#/demo/operations';
await mkdir('test-results/practice', { recursive: true });
const go = async (i) => {
  await p.locator('.operations-tour details').evaluate((e) => (e.open = true));
  await p.locator('.operations-tour ol li').nth(i).getByRole('button').click();
};
const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('crazykids-experience-v2')).state.demo);
try {
  await p.goto(base);
  const original = (await state()).operations;
  await p.getByRole('button', { name: 'Iniciar práctica con respaldo' }).click();
  await expect(p.getByLabel('Color', { exact: true }).first()).toHaveValue('Azul');
  await expect(p.getByLabel('Color', { exact: true }).nth(1)).toHaveValue('Rosa');
  await p.getByRole('button', { name: 'Guardar para revisión' }).click();
  await go(1);
  await p.getByRole('button', { name: 'Revisar pedido 0625 referencia X6311 color Azul' }).click();
  await p.getByRole('button', { name: 'Enviar a Bodega', exact: true }).click();
  await go(9);
  await p.getByRole('button', { name: /^X6311 / }).click();
  const blue = p.getByRole('button', { name: /Orden 0625, talla 4:.*color Azul/ });
  await blue.click();
  await p.getByRole('button', { name: 'Sumar una al empaque seleccionado' }).click();
  await expect(p.getByRole('button', { name: /Orden 0625, talla 4: 0 empacadas de 1, color Rosa/ })).toBeVisible();
  await p.screenshot({ path: 'test-results/practice/packing-colors.png', fullPage: false });
  await p.reload();
  await p.getByRole('button', { name: /^X6311 / }).click();
  await expect(p.getByRole('button', { name: /Orden 0625, talla 4: 1 empacadas de 2, color Azul/ })).toBeVisible();
  assert.deepEqual((await state()).operationsBackup, original);
  await p.getByRole('button', { name: 'Inventario por color', exact: true }).click();
  await expect(p.getByRole('heading', { name: 'Inventario por color y talla' })).toBeVisible();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: 'test-results/practice/inventory-mobile.png', fullPage: false });
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await go(3);
  await p.getByRole('button', { name: /Cargar ejemplo · J2530/ }).click();
  await p.getByRole('button', { name: 'Confirmar terminación' }).click();
  await expect(p.getByText('Recibir 150 prendas pendientes.', { exact: true })).toBeVisible();
  await go(6);
  await expect(p.getByText('Recibir 150 prendas pendientes.', { exact: true }).first()).toBeVisible();
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.screenshot({ path: 'test-results/practice/next-step.png', fullPage: false });
  await p.getByRole('button', { name: 'Reiniciar solo práctica' }).click();
  assert.equal(
    (await state()).operations.orders.some((o) => o.id === '0625'),
    false,
  );
  assert.deepEqual((await state()).operationsBackup, original);
  await p.getByRole('button', { name: 'Volver a mis datos' }).click();
  assert.deepEqual((await state()).operations, original);
  assert.equal((await state()).operationsBackup, undefined);
  await p.reload();
  assert.deepEqual((await state()).operations, original);
  assert.deepEqual(errors, []);
  console.log(
    'PASS practice, multicolor order, isolated packing, color inventory, next owner, reload, restart and exact restore',
  );
} finally {
  await b.close();
}

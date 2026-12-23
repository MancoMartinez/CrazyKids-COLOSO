// Dos personas en dos navegadores: Ventas crea y envía una orden, Bodega la ve sin recargar. Necesita Google Chrome y la
// web compilada (npm run servidor:web). Uso: npm run test:servidor:navegador
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { armar, carpetaWeb } from '../coloso.js';
import { crearApp } from '../http/app.js';

const partes = await armar({}),
  app = await crearApp({ ...partes, carpetaWeb }),
  { nuevas } = await partes.cuentas.crearFaltantes(),
  claves = Object.fromEntries(nuevas.map((n) => [n.id, n.clave]));
const url = await app.listen({ host: '127.0.0.1', port: 0 });
const chrome = await chromium.launch({ channel: 'chrome', args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
const errores = [],
  tomas = process.env.COLOSO_TOMAS;

async function entrar(usuario, vista = { width: 1440, height: 900 }) {
  const c = await chrome.newContext({ viewport: vista, reducedMotion: 'reduce' }),
    p = await c.newPage();
  p.on('pageerror', (e) => errores.push(`${usuario}: ${e.message}`));
  p.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !/ERR_INTERNET_DISCONNECTED|409/.test(m.text()) &&
      errores.push(`${usuario}: ${m.text()}`),
  );
  await p.goto(url);
  await p.getByLabel('Usuario', { exact: true }).fill(usuario);
  await p.getByRole('textbox', { name: 'Contraseña' }).fill(claves[usuario]);
  await p.getByRole('button', { name: 'Ingresar' }).click();
  await p.getByLabel('Contraseña nueva · mínimo').fill(`propia-${usuario}`);
  await p.getByLabel('Repite la contraseña').fill(`propia-${usuario}`);
  await p.getByRole('button', { name: 'Guardar contraseña' }).click();
  await p.locator('.work-app').waitFor();
  return p;
}
const menu = (p, nombre) => p.locator('.work-nav').getByRole('button', { name: nombre }).click();
const toma = (p, n) => tomas && p.screenshot({ path: `${tomas}/${n}.png` });

try {
  const [ventas, bodega] = await Promise.all([entrar('adiela'), entrar('bodega', { width: 1024, height: 768 })]);
  // Bodega está mirando su cola todo el tiempo: nunca recarga.
  assert.equal(await bodega.getByText('Tienda en vivo').count(), 0);

  await menu(ventas, 'Nuevo pedido');
  await ventas.getByLabel('Cliente *').pressSequentially('Tienda en vivo', { delay: 15 });
  await ventas.getByLabel('Ciudad *').pressSequentially('Bogotá', { delay: 15 });
  await ventas.getByLabel('Dirección de entrega *').pressSequentially('Calle 10 # 5-20', { delay: 15 });
  for (const talla of ['6', '8'])
    await ventas
      .getByRole('spinbutton', { name: new RegExp(`(^|\\D)${talla}$`) })
      .first()
      .fill('2');
  await toma(ventas, '1-pedido');

  // Se va el internet justo al enviar.
  await ventas.context().setOffline(true);
  await ventas.locator('form button[type=submit]').click();
  await ventas.getByRole('alert').filter({ hasText: 'por guardar' }).waitFor({ timeout: 30000 });
  await toma(ventas, '2-sin-conexion');
  await ventas.context().setOffline(false);
  await ventas.getByText('Guardado · datos compartidos').waitFor({ timeout: 30000 });

  const [orden] = (await partes.operacion.estadoPara({ id: 'adiela', role: 'sales' })).operaciones.orders;
  assert.equal(orden.client, 'Tienda en vivo');
  await ventas.goto(`${url}/#/demo/operations/sales/review/${orden.id}`);
  await ventas.getByRole('button', { name: 'Enviar a Bodega' }).first().click();
  await bodega.getByText('Tienda en vivo').first().waitFor({ timeout: 10000 });
  await toma(bodega, '3-bodega');

  // Recargar conserva la sesión y los datos; salir los cierra.
  await bodega.reload();
  await bodega.getByText('Tienda en vivo').first().waitFor();
  assert.equal(
    await bodega.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }).includes('Tienda')),
    false,
  );
  await bodega.getByRole('button', { name: 'Cerrar sesión' }).click();
  await bodega.getByRole('heading', { name: 'Iniciar sesión' }).waitFor();
  assert.deepEqual(errores, []);
  console.log('Bien: dos usuarios, corte de internet, aviso en vivo, recarga y cierre de sesión.');
} finally {
  await chrome.close();
  await app.close();
  await partes.db.cerrar();
}

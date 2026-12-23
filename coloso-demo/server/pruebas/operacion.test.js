import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevo, borrador, pedido } from './apoyo.js';
import { userById } from '../dominio/reglas.js';
import { aplicar } from '../../src/servidor/parche.js';

test('una orden de Ventas llega a Bodega, se empaca y se despacha; el inventario baja una sola vez', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const { id } = await pedido(s, 'Tienda A');
  assert.ok(id);
  assert.ok(!(await s.ver('bodega')).orders.some((o) => o.id === id), 'Bodega no la ve antes de la revisión');
  assert.ok((await s.hacer('adiela', 'AUTHORIZE', { id })).ok);
  const o = (await s.ver('bodega')).orders.find((x) => x.id === id),
    antes = (await s.ver('bodega')).stock.X6311[6];
  for (const size of ['6', '8'])
    assert.ok((await s.hacer('bodega', 'PACK', { id, lineId: o.lines[0].id, ref: 'X6311', size, quantity: 1 })).ok);
  assert.ok((await s.hacer('bodega', 'PICKER', { id, value: 'Paola' })).ok);
  assert.ok((await s.hacer('bodega', 'SHIP', { id, packages: 1, verified: true })).ok);
  assert.equal((await s.ver('adiela')).orders.find((x) => x.id === id).status, 'Despachado');
  assert.equal((await s.ver('bodega')).stock.X6311[6], antes - 1);
  assert.equal((await s.hacer('bodega', 'SHIP', { id, packages: 1, verified: true })).ok, false);
});

test('acciones simultáneas: ninguna pisa a la otra y no se repiten números de orden', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const notas = Array.from({ length: 20 }, (_, i) =>
      s.hacer('diseno', 'DESIGN_NOTE', { noteType: 'Otro', text: `Aviso ${i}` }),
    ),
    clientes = Array.from({ length: 20 }, (_, i) =>
      s.hacer('local-2281', 'RETAIL_CLIENT', { client: { name: `Cliente ${i}` } }),
    );
  assert.ok((await Promise.all([...notas, ...clientes])).every((r) => r.ok));
  const ops = await s.ver('martha');
  assert.equal(new Set(ops.designNotes.map((n) => n.id)).size, 20);
  assert.equal(new Set(ops.retail.clients.map((c) => c.id)).size, 20);
});

test('dos personas envían la misma orden a Bodega al tiempo: solo una lo logra', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const { id } = await pedido(s, 'Tienda B');
  const r = await Promise.all([s.hacer('adiela', 'AUTHORIZE', { id }), s.hacer('adiela', 'AUTHORIZE', { id })]);
  assert.deepEqual(r.map((x) => x.ok).sort(), [false, true]);
});

test('una acción reenviada tras un corte de internet no se aplica dos veces', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const datos = { noteType: 'Otro', text: 'Una vez' };
  await s.hacer('diseno', 'DESIGN_NOTE', datos, 'misma-accion');
  const r = await s.hacer('diseno', 'DESIGN_NOTE', datos, 'misma-accion');
  assert.deepEqual([r.ok, r.recargar], [true, true]);
  assert.equal((await s.ver('diseno')).designNotes.length, 1);
});

test('el navegador no puede hacerse pasar por otra área ni usuario', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const intento = { role: 'direction', user: 'martha', type: 'RESET', month: '2026-11', sales: 1, cost: 1 };
  assert.equal((await s.hacer('bodega', 'RETAIL_MONTH', intento)).ok, false);
  assert.equal((await s.hacer('contabilidad', 'RETAIL_MONTH', intento)).ok, false);
  assert.equal((await s.hacer('martha', 'RETAIL_MONTH', intento)).ok, true);
});

test('cada usuario tiene su borrador y escribirlo no molesta a los demás', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  let avisos = 0;
  s.operacion.on('cambio', () => avisos++);
  await s.hacer('adiela', 'DRAFT', { draft: borrador(await s.ver('adiela')) });
  assert.equal((await s.ver('adiela')).draft.client, 'Cliente de prueba');
  assert.equal((await s.ver('martha')).draft.client, '');
  assert.equal(avisos, 0);
});

test('la llave de Martha se revisa en el servidor, no sale de él y se bloquea tras cinco intentos', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const { llave } = await s.cuentas.crearFaltantes();
  await s.hacer('adiela', 'DRAFT', { draft: borrador(await s.ver('adiela')) });
  const line = (await s.ver('adiela')).draft.lines[0].id;
  assert.equal(
    (await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 20000, authKey: '7777' })).motivo,
    'La llave no es correcta.',
  );
  assert.ok((await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 20000, authKey: llave })).ok);
  assert.equal((await s.ver('adiela')).draft.lines[0].price, 20000);
  assert.ok((await s.hacer('martha', 'AUTH_KEY', { current: llave, next: '482913' })).ok);
  assert.equal((await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 21000, authKey: llave })).ok, false);
  assert.ok((await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 21000, authKey: '482913' })).ok);
  const todo =
    JSON.stringify(await s.db.consultar('SELECT * FROM movimientos')) +
    JSON.stringify(await s.db.consultar('SELECT * FROM estado')) +
    JSON.stringify(await s.ver('martha'));
  assert.ok(!todo.includes('482913') && !todo.includes(llave));
  for (let i = 0; i < 5; i++) await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 1000, authKey: '0000' });
  assert.match(
    (await s.hacer('adiela', 'PRICE_OVERRIDE', { line, price: 1000, authKey: '482913' })).motivo,
    /Espera 15 minutos/,
  );
});

test('los parches reconstruyen exactamente la vista de cada área', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const ids = ['martha', 'adiela', 'produccion', 'bodega', 'local-2281', 'johana', 'diseno'],
    copia = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await s.ver(id)])));
  s.operacion.on('cambio', (c) => {
    for (const id of ids)
      copia[id] = aplicar(copia[id], JSON.parse(JSON.stringify(s.operacion.parches(c, userById(id)))));
  });
  const { id } = await pedido(s, 'Tienda C');
  await s.hacer('adiela', 'AUTHORIZE', { id });
  await s.hacer('adiela', 'PAYMENT', { id, amount: 1000 });
  await s.hacer('produccion', 'PROD_CREATE', { cutId: '950', base: 'Base', origin: 'CK', quantities: { 6: 10 } });
  await s.hacer('produccion', 'PROD_ADVANCE', { cutId: '950' });
  await s.hacer('martha', 'RETAIL_ARTICLE', {
    article: { ref: 'Z1', name: 'Nueva', prices: { Detal: 50000 }, cost: 12345 },
  });
  await s.hacer('local-2281', 'RETAIL_MOVE', { move: { storeId: '2281', type: 'Entrada', ref: 'Z1', qty: 5 } });
  await s.hacer('martha', 'RETAIL_MONTH', { month: '2026-11', sales: 5, cost: 2 });
  await s.hacer('martha', 'RETAIL_MONTH', { month: '2026-11', remove: true });
  for (const u of ids) {
    const { draft: a, ...real } = await s.ver(u),
      { draft: b, ...armada } = copia[u];
    assert.deepEqual(armada, real, u);
  }
});

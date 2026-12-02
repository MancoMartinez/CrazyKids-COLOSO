import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialOperations,
  operationsReducer as reduce,
  available,
  sizes,
  curve,
  draftErrors,
  newLine,
  blankDraft,
  levelUnits,
  queueOrder,
  branchesOf,
  curveFromText,
} from '../src/operationsModel.js';
import { identifyLines } from '../src/colorInventory.js';
const act = (s, role, kind, rest = {}, user) => reduce(s, { role, kind, user, ...rest });
const base = { ...blankDraft(), client: 'Cliente con dos tiendas · ejemplo', city: 'Barranquilla', address: 'Calle 1' };

test('talonario notation: 2xT, «2x talla», «4=2» and «10-16 2xT» fill the curve', () => {
  assert.deepEqual(curveFromText('4-6=1xT 8-16=2x talla'), {
    ...curve(),
    4: 1,
    6: 1,
    8: 2,
    10: 2,
    12: 2,
    14: 2,
    16: 2,
  });
  assert.deepEqual(curveFromText('4=2 6-16=2xT'), { ...curve(), 4: 2, 6: 2, 8: 2, 10: 2, 12: 2, 14: 2, 16: 2 });
  assert.deepEqual(curveFromText('10-16 2xT'), { ...curve(), 10: 2, 12: 2, 14: 2, 16: 2 });
  assert.deepEqual(
    curveFromText('4-8/2 10-16/3'),
    { ...curve(), 4: 2, 6: 2, 8: 2, 10: 3, 12: 3, 14: 3, 16: 3 },
    'orden 0409: 18 prendas',
  );
});

test('pedir por unidades: the total is spread across sizes with available stock', () => {
  const s = initialOperations();
  const line = { ...newLine('X6311'), id: 'line-1' };
  const r = levelUnits(s, [line], line, 24);
  assert.equal(r.placed, 24);
  assert.equal(r.missing, 0);
  assert.ok(sizes.every((z) => r.quantities[z] <= available(s, 'X6311', z, line.color)));
  assert.ok(
    Math.max(...sizes.map((z) => r.quantities[z])) - Math.min(...sizes.map((z) => r.quantities[z])) <= 1,
    'reparto parejo',
  );
  const ranged = levelUnits(s, [line], line, 8, '8', '16');
  assert.deepEqual(
    ['2', '4', '6'].map((z) => ranged.quantities[z]),
    [0, 0, 0],
  );
  const big = levelUnits(s, [line], line, 1000);
  assert.ok(big.missing > 0, 'no reparte más de lo que hay');
  const other = { ...line, id: 'line-2', quantities: { ...curve(), 4: available(s, 'X6311', '4', 'Por confirmar') } };
  assert.equal(
    levelUnits(s, [line, other], line, 8).quantities['4'],
    0,
    'lo que ya tiene otra línea del borrador no se cuenta dos veces',
  );
});

test('one order for two stores of the same client: one copy, packing and dispatch per store, lonas leave supplies', () => {
  let s = initialOperations();
  const branches = [
    { id: 'T1', name: 'Barranquilla', city: 'Barranquilla', address: 'Calle 1' },
    { id: 'T2', name: 'Lorica', city: 'Lorica', address: 'Carrera 2' },
  ];
  const lines = identifyLines([
    { ...newLine('X6311', 1), branch: 'T1' },
    { ...newLine('X6311', 1), branch: 'T2' },
  ]);
  assert.ok(
    draftErrors({ ...base, branches, lines: lines.map((l) => ({ ...l, branch: undefined })) }).includes(
      'Indica a qué tienda va cada línea.',
    ),
  );
  assert.ok(
    draftErrors({ ...base, branches: [branches[0]], lines }).length > 0,
    'una sola tienda no es pedido multitienda',
  );
  assert.deepEqual(draftErrors({ ...base, branches, lines, urgent: true, deliveryDate: '2099-01-15' }), []);
  assert.ok(
    draftErrors({ ...base, branches, lines, deliveryDate: '2000-01-01' }).includes(
      'La fecha de entrega no puede ser anterior a la fecha del pedido.',
    ),
  );
  s = act(s, 'sales', 'DRAFT', { draft: { ...base, branches, lines, urgent: true, deliveryDate: '2099-01-15' } });
  s = act(s, 'sales', 'SUBMIT');
  const id = s.orders[0].id;
  assert.equal(branchesOf(s.orders[0]).length, 2);
  assert.equal(s.orders[0].urgent, true);
  s = act(s, 'sales', 'AUTHORIZE', { id });
  assert.equal(s.orders.find((o) => o.id === id).status, 'En empaque');
  s = act(s, 'sales', 'NOTE', { id, text: 'Empezar despachos desde el 15 · parciales' }, 'adiela');
  s = act(s, 'warehouse', 'NOTE', { id, text: 'Lorica sale mañana' }, 'bodega');
  assert.deepEqual(
    s.orders.find((o) => o.id === id).log.map((x) => x.by),
    ['Adiela', 'Paola'],
  );
  assert.equal(act(s, 'store', 'NOTE', { id, text: 'x' }), s, 'los locales no escriben en la orden');
  const o = () => s.orders.find((x) => x.id === id);
  for (const l of o().lines.filter((l) => l.branch === 'T1'))
    for (const z of sizes)
      if (l.quantities[z]) s = act(s, 'warehouse', 'PACK', { id, lineId: l.id, size: z, quantity: l.quantities[z] });
  assert.equal(
    act(s, 'warehouse', 'SHIP', { id, branch: 'T1', packages: 2, verified: true }),
    s,
    'sin responsable no sale',
  );
  s = act(s, 'warehouse', 'PICKER', { id, value: 'Luz' });
  assert.equal(
    act(s, 'warehouse', 'SHIP', { id, branch: 'T2', packages: 1, verified: true }),
    s,
    'Lorica aún no está empacada',
  );
  const outs = s.production.supplyOuts?.length || 0;
  s = act(s, 'warehouse', 'SHIP', { id, branch: 'T1', packages: 2, verified: true });
  assert.equal(o().status, 'En empaque', 'la orden sigue abierta hasta la última tienda');
  assert.equal(o().shipments.T1.lonas, 2);
  assert.equal(s.production.supplyOuts.length, outs + 1);
  assert.equal(s.production.supplyOuts.at(-1).destination, `Pedido ${id} · Barranquilla`);
  const t1 = o().lines.find((l) => l.branch === 'T1');
  assert.equal(
    act(s, 'warehouse', 'PACK', { id, lineId: t1.id, size: '4', quantity: 0 }),
    s,
    'lo despachado no se vuelve a abrir',
  );
  assert.equal(
    act(s, 'warehouse', 'SHIP', { id, branch: 'T1', packages: 1, verified: true }),
    s,
    'una tienda sale una sola vez',
  );
  for (const l of o().lines.filter((l) => l.branch === 'T2'))
    for (const z of sizes)
      if (l.quantities[z]) s = act(s, 'warehouse', 'PACK', { id, lineId: l.id, size: z, quantity: l.quantities[z] });
  s = act(s, 'warehouse', 'SHIP', { id, branch: 'T2', packages: 1, verified: true });
  assert.equal(o().status, 'Despachado');
  assert.equal(o().packages, 3);
});

test('Bodega queue: despacho inmediato first, then the nearest delivery date', () => {
  const list = [
    { id: '1', deliveryDate: '2026-12-20' },
    { id: '2', urgent: true },
    { id: '3', deliveryDate: '2026-12-01' },
    { id: '4' },
  ].sort(queueOrder);
  assert.deepEqual(
    list.map((o) => o.id),
    ['2', '3', '1', '4'],
  );
});

test('Ventas can mark urgency on an open order; only listed people take an order in Bodega', () => {
  let s = initialOperations();
  const id = s.orders.find((o) => o.status === 'En empaque').id;
  s = act(s, 'sales', 'URGENT', { id, value: true });
  assert.equal(s.orders.find((o) => o.id === id).urgent, true);
  assert.equal(act(s, 'warehouse', 'URGENT', { id, value: false }), s);
  assert.equal(act(s, 'warehouse', 'PICKER', { id, value: 'Alguien' }), s);
  assert.equal(act(s, 'warehouse', 'PICKER', { id, value: 'Paola' }).orders.find((o) => o.id === id).pickedBy, 'Paola');
});

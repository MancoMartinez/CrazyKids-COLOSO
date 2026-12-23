import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialOperations,
  normalizeOperations,
  operationsReducer as reduce,
  available,
  sizes,
  exampleDraft,
  curve,
  draftErrors,
  orderUnits,
  referenceDistribution,
  paymentState,
} from '../src/operationsModel.js';
import { initialState, demoReducer } from '../src/model.js';
const act = (s, role, kind, rest = {}) => reduce(s, { role, kind, ...rest });
function submitted() {
  let s = initialOperations();
  s = act(s, 'sales', 'DRAFT', { draft: exampleDraft() });
  return act(s, 'sales', 'SUBMIT');
}
function ready() {
  let s = submitted();
  return act(s, 'sales', 'AUTHORIZE', { id: '0625' });
}
test('one multi-reference order passes from Adiela to sales review and warehouse without retyping', () => {
  let s = submitted();
  const o = s.orders[0];
  assert.equal(o.id, '0625');
  assert.equal(o.status, 'En revisión');
  assert.equal(orderUnits(o), 24);
  assert.equal(o.lines.length, 2);
  assert.equal(available(s, 'X6311', '4'), 10);
  assert.equal(act(s, 'admin', 'AUTHORIZE', { id: o.id }), s);
  s = act(s, 'sales', 'AUTHORIZE', { id: o.id });
  assert.equal(s.orders[0].status, 'En empaque');
  assert.equal(available(s, 'X6311', '4'), 8);
  assert.equal(available(s, 'X6312', '4'), 9);
  assert.equal(act(s, 'sales', 'AUTHORIZE', { id: o.id }), s);
  assert.equal(act(s, 'warehouse', 'BILL', { rate: 3500 }), s);
});
test('packing corrections, role restrictions, verification and dispatch avoid double discount', () => {
  let s = ready();
  const opening = s.stock.X6311['4'];
  const update = { id: '0625', ref: 'X6311', size: '4', quantity: 2 };
  assert.equal(act(s, 'sales', 'PACK', update), s);
  assert.equal(act(s, 'admin', 'PACK', update), s);
  s = act(s, 'warehouse', 'PACK', update);
  assert.equal(s.stock.X6311['4'], opening - 2);
  assert.equal(available(s, 'X6311', '4'), 8);
  s = act(s, 'warehouse', 'PACK', { ...update, quantity: 1 });
  assert.equal(s.stock.X6311['4'], opening - 1);
  assert.equal(available(s, 'X6311', '4'), 8);
  assert.equal(act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true }), s);
  for (const line of s.orders[0].lines)
    for (const size of sizes)
      s = act(s, 'warehouse', 'PACK', { id: '0625', ref: line.ref, size, quantity: line.quantities[size] });
  assert.equal(act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1 }), s);
  s = act(s, 'warehouse', 'ISSUE', { id: '0625', message: 'Bolsa rota' });
  assert.equal(act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true }), s);
  s = act(s, 'warehouse', 'ISSUE', { id: '0625', message: '' });
  assert.equal(act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true }), s, 'sin responsable no sale');
  assert.equal(act(s, 'warehouse', 'PICKER', { id: '0625', value: 'Pedro' }), s);
  s = act(s, 'warehouse', 'PICKER', { id: '0625', value: 'Paola' });
  s = act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true });
  assert.equal(s.stock.X6311['4'], opening - 2);
  assert.equal(act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true }), s);
});
test('missing destinations, shortages and malformed curves block handoff', () => {
  let s = initialOperations();
  assert.equal(act(s, 'sales', 'AUTHORIZE', { id: '872' }), s);
  s = submitted();
  s.stock.X6311['4'] = 1;
  assert.equal(act(s, 'sales', 'AUTHORIZE', { id: '0625' }), s);
  assert.ok(draftErrors({ ...exampleDraft(), client: '' }).length);
  assert.ok(draftErrors({ ...exampleDraft(), lines: [] }).length);
  for (const bad of [-1, 1.5, NaN, Infinity, 1001]) {
    const d = exampleDraft();
    d.lines[0].quantities['4'] = bad;
    assert.ok(draftErrors(d).length);
  }
  s = ready();
  for (const quantity of [-1, 2.5, 3, NaN, Infinity])
    assert.equal(act(s, 'warehouse', 'PACK', { id: '0625', ref: 'X6311', size: '4', quantity }), s);
});
test('returned order is editable by its owner, retains id, and can be submitted only once', () => {
  let s = submitted();
  s = act(s, 'sales', 'RETURN', { id: '0625', reason: 'Ajustar curva' });
  s = act(s, 'sales', 'EDIT_RETURNED', { id: '0625' });
  assert.equal(s.draft.editId, '0625');
  s = act(s, 'sales', 'SUBMIT');
  assert.equal(s.orders.filter((o) => o.id === '0625').length, 1);
  assert.equal(s.orders[0].status, 'En revisión');
  assert.equal(act(s, 'sales', 'SUBMIT'), s);
});
test('warehouse owns location and packing instructions; sales owns destination', () => {
  let s = ready();
  assert.equal(act(s, 'admin', 'LOCATION', { ref: 'X6311', value: 'Z-01' }), s);
  s = act(s, 'warehouse', 'LOCATION', { ref: 'X6311', value: 'Z-01' });
  assert.equal(s.locations.X6311, 'Z-01');
  assert.equal(act(s, 'warehouse', 'ASSIGN', { id: '0625', field: 'destination', value: 'Elsewhere' }), s);
  s = act(s, 'warehouse', 'PACK_NOTE', { id: '0625', value: 'Separar por talla' });
  assert.equal(s.orders[0].instructions, 'Separar por talla');
});
test('legacy receipt and bill commands cannot bypass the production ledger', () => {
  const s = initialOperations();
  assert.equal(act(s, 'warehouse', 'RECEIVE', { quantities: s.workshop.planned }), s);
  assert.equal(act(s, 'admin', 'BILL', { rate: 3500 }), s);
});
test('old saved data migrates without losing packing, stock or accounts; reset starts fresh', () => {
  const old = {
    stock: { S6207: curve(10) },
    orders: [
      {
        id: '872',
        client: 'Original',
        seller: 'Adiela',
        ref: 'S6207',
        quantities: curve(2),
        packed: curve(2),
        price: 39000,
        status: 'En empaque',
      },
    ],
    workshop: initialOperations().workshop,
    history: [],
  };
  const s = normalizeOperations(old);
  const demoIncoming = s.orders
    .filter((o) => o.id.startsWith('DIST-'))
    .reduce((n, o) => n + (o.lines.find((l) => l.ref === 'S6207')?.quantities['4'] || 0), 0);
  assert.equal(s.stock.S6207['4'], 10 + demoIncoming);
  assert.equal(s.orders.find((o) => o.id === '872').lines[0].packed['4'], 2);
  assert.equal(s.orders.find((o) => o.id === '872').status, 'En empaque');
  assert.equal(normalizeOperations(s), s);
  const state = { ...initialState(), operations: old };
  const next = demoReducer(state, {
    type: 'OPS',
    role: 'warehouse',
    kind: 'PACK',
    id: '872',
    ref: 'S6207',
    size: '4',
    quantity: 1,
  });
  assert.equal(next.operations.stock.S6207['4'], 11 + demoIncoming);
  assert.equal(demoReducer(next, { type: 'RESET' }).operations.version, 2);
});

test('meeting examples upgrade saved v2 once and preserve existing orders, draft and progress', () => {
  const original = initialOperations();
  const old = {
    ...original,
    examplesVersion: undefined,
    orders: original.orders.filter((o) => !o.example),
    draft: { ...exampleDraft(), client: 'My unsent work' },
  };
  const upgraded = normalizeOperations(old);
  assert.equal(upgraded.draft, old.draft);
  for (const o of old.orders)
    assert.equal(
      upgraded.orders.find((x) => x.id === o.id),
      o,
    );
  assert.equal(
    upgraded.orders.filter(
      (o) => o.example && o.id.startsWith('DEMO-') && ['En empaque', 'Incompleto'].includes(o.status),
    ).length,
    2,
  );
  assert.equal(upgraded.orders.filter((o) => o.example && o.status === 'Despachado').length, 1);
  assert.equal(normalizeOperations(upgraded), upgraded);
  const changed = act(upgraded, 'warehouse', 'PACK', { id: 'DEMO-872', ref: 'S6207', size: '4', quantity: 1 });
  assert.equal(normalizeOperations(changed).orders.find((o) => o.id === 'DEMO-872').lines[0].packed['4'], 1);
  for (const [ref, stock] of Object.entries(changed.stock))
    for (const size of sizes) assert.ok(available(changed, ref, size) >= 0);
});

test('distribution groups one reference across invoices and preserves all size totals', () => {
  let s = initialOperations();
  const before = referenceDistribution(s, 'S6226');
  assert.ok(before.rows.length >= 4);
  for (const size of sizes) {
    assert.equal(
      before.requested[size],
      before.rows.reduce((n, r) => n + r.line.quantities[size], 0),
    );
    assert.equal(before.requested[size] - before.packed[size], before.remaining[size]);
  }
  const target = before.rows.find((r) => r.order.id === 'DIST-454'),
    other = s.orders.find((o) => o.id === 'DIST-465');
  const oldShelf = s.stock.S6226['4'];
  s = act(s, 'warehouse', 'PACK', { id: target.order.id, ref: 'S6226', size: '4', quantity: 1 });
  const after = referenceDistribution(s, 'S6226');
  assert.equal(after.total, before.total);
  assert.equal(after.done, before.done + 1);
  assert.equal(after.pending, before.pending - 1);
  assert.equal(s.stock.S6226['4'], oldShelf - 1);
  assert.equal(
    s.orders.find((o) => o.id === 'DIST-465'),
    other,
  );
  assert.equal(s.orders.find((o) => o.id === 'DIST-454').lines.find((l) => l.ref === 'S6207').packed['4'], 0);
  s = act(s, 'warehouse', 'PACK', { id: target.order.id, ref: 'S6226', size: '4', quantity: 0 });
  assert.deepEqual(referenceDistribution(s, 'S6226').remaining, before.remaining);
});
test('volume migration adds matching stock and reservations once without changing old available stock', () => {
  const current = initialOperations();
  const old = {
    ...current,
    distributionVersion: undefined,
    orders: current.orders.filter((o) => !o.id.startsWith('DIST-')),
  };
  const avail = available(old, 'X6311', '4');
  const migrated = normalizeOperations(old);
  assert.equal(available(migrated, 'X6311', '4'), avail);
  assert.equal(normalizeOperations(migrated), migrated);
  assert.equal(migrated.orders.filter((o) => o.id.startsWith('DIST-')).length, 4);
});

test('partial delivery by reference: ready lines leave first with their client date; the order closes with the last', () => {
  let s = initialOperations();
  const d = exampleDraft();
  d.date = '2026-12-10'; // fechas fijas: la prueba no depende del día en que corre
  d.deliveryDate = '2026-12-31';
  d.lines[0].scheduled = '2026-12-15';
  assert.ok(
    draftErrors({ ...d, lines: [{ ...d.lines[0], scheduled: '2027-01-15' }, d.lines[1]] }).length,
    'no pasa la entrega final',
  );
  s = act(s, 'sales', 'DRAFT', { draft: d });
  s = act(s, 'sales', 'SUBMIT');
  s = act(s, 'sales', 'AUTHORIZE', { id: '0625' });
  s = act(s, 'warehouse', 'PICKER', { id: '0625', value: 'Paola' });
  const [first, second] = s.orders[0].lines;
  assert.equal(first.scheduled, '2026-12-15');
  for (const size of sizes)
    s = act(s, 'warehouse', 'PACK', { id: '0625', ref: first.ref, size, quantity: first.quantities[size] });
  assert.equal(
    act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true, lines: [second.id] }),
    s,
    'una línea sin empacar no sale',
  );
  s = act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true, lines: [first.id] });
  assert.equal(s.orders[0].status, 'En empaque');
  assert.deepEqual(s.orders[0].shipments['parcial-1'].lines, [first.id]);
  assert.equal(
    act(s, 'warehouse', 'SHIP', { id: '0625', packages: 1, verified: true, lines: [first.id] }),
    s,
    'no sale dos veces',
  );
  for (const size of sizes)
    s = act(s, 'warehouse', 'PACK', { id: '0625', ref: second.ref, size, quantity: second.quantities[size] });
  s = act(s, 'warehouse', 'SHIP', { id: '0625', packages: 2, verified: true });
  assert.equal(s.orders[0].status, 'Despachado');
  assert.equal(s.orders[0].packages, 3);
  assert.deepEqual(s.orders[0].shipments.final.lines, [second.id]);
});

test('wholesale client pays 50/50: deposit, partial payments and balance are tracked per order', () => {
  let s = ready();
  const o = s.orders[0],
    { total, half } = paymentState(o);
  assert.equal(paymentState(o).label, 'Sin abono');
  assert.equal(act(s, 'warehouse', 'PAYMENT', { id: o.id, amount: half }), s, 'Bodega no registra pagos');
  assert.equal(reduce(s, { role: 'direction', user: 'contabilidad', kind: 'PAYMENT', id: o.id, amount: half }), s);
  s = act(s, 'sales', 'PAYMENT', { id: o.id, amount: 1000, method: 'Transferencia' });
  assert.equal(paymentState(s.orders[0]).label, 'Abono parcial');
  s = reduce(s, { role: 'direction', user: 'yazmin', kind: 'PAYMENT', id: o.id, amount: half - 1000 });
  assert.equal(paymentState(s.orders[0]).label, 'Abono 50 % recibido');
  assert.equal(s.orders[0].payments[1].by, 'Yazmín');
  assert.equal(act(s, 'sales', 'PAYMENT', { id: o.id, amount: total }), s, 'no se paga más del saldo');
  s = act(s, 'sales', 'PAYMENT', { id: o.id, amount: paymentState(s.orders[0]).due });
  assert.equal(paymentState(s.orders[0]).label, 'Pagado');
  assert.equal(paymentState(s.orders[0]).due, 0);
});

test('Martha’s key authorizes a price change on a line, voids a registered payment and can be changed only by her', () => {
  let s = initialOperations();
  s = act(s, 'sales', 'DRAFT', { draft: exampleDraft() });
  const line = s.draft.lines[0];
  assert.equal(
    act(s, 'sales', 'PRICE_OVERRIDE', { line: line.id, price: 9900, authKey: '0000' }),
    s,
    'llave equivocada',
  );
  s = act(s, 'sales', 'PRICE_OVERRIDE', { line: line.id, price: 9900, authKey: '7777' });
  assert.equal(s.draft.lines[0].price, 9900);
  assert.equal(s.draft.lines[0].priceList, 'Autorizado por Martha');
  s = act(s, 'sales', 'DRAFT', {
    draft: { ...s.draft, lines: s.draft.lines.map((l) => ({ ...l, override: { price: 1 } })) },
  });
  assert.equal(s.draft.lines[0].price, 9900, 'un borrador no trae precios autorizados por su cuenta');
  assert.equal(s.draft.lines[1].override, undefined);
  s = act(s, 'sales', 'SUBMIT');
  assert.equal(s.orders[0].lines[0].price, 9900);
  s = act(s, 'sales', 'AUTHORIZE', { id: '0625' });
  s = act(s, 'sales', 'PAYMENT', { id: '0625', amount: 5000 });
  const pay = s.orders[0].payments[0];
  assert.equal(
    act(s, 'sales', 'PAYMENT_VOID', { id: '0625', paymentId: pay.id, reason: 'Valor errado' }),
    s,
    'sin llave',
  );
  s = act(s, 'sales', 'PAYMENT_VOID', { id: '0625', paymentId: pay.id, reason: 'Valor errado', authKey: '7777' });
  assert.equal(paymentState(s.orders[0]).paid, 0);
  assert.equal(
    reduce(s, { role: 'direction', user: 'yazmin', kind: 'AUTH_KEY', current: '7777', next: '4321' }),
    s,
    'solo Martha',
  );
  s = reduce(s, { role: 'direction', user: 'martha', kind: 'AUTH_KEY', current: '7777', next: '4321' });
  assert.equal(act(s, 'sales', 'PAYMENT', { id: '0625', amount: 1000 }).orders[0].payments.length, 2);
  assert.equal(s.authKey, '4321');
});

test('Diseño tells Ventas what changes in the catalog; both reply and follow it until it is published', () => {
  let s = initialOperations();
  assert.equal(act(s, 'warehouse', 'DESIGN_NOTE', { noteType: 'Cambio de foto', ref: 'X6311', text: 'Foto nueva' }), s);
  assert.equal(act(s, 'design', 'DESIGN_NOTE', { noteType: 'Inventado', text: 'x' }), s);
  s = act(s, 'design', 'DESIGN_NOTE', {
    noteType: 'Cambio de foto',
    ref: 'x6311',
    text: 'Foto nueva de frente y espalda',
  });
  const id = s.designNotes[0].id;
  assert.equal(s.designNotes[0].ref, 'X6311');
  s = reduce(s, { role: 'sales', user: 'adiela', kind: 'DESIGN_REPLY', noteId: id, text: 'La subo hoy a Publuu' });
  assert.equal(s.designNotes[0].replies[0].by, 'Adiela');
  s = reduce(s, {
    role: 'sales',
    user: 'adiela',
    kind: 'DESIGN_STATUS',
    noteId: id,
    status: 'Publicado en el catálogo',
  });
  assert.equal(s.designNotes[0].status, 'Publicado en el catálogo');
  // Por la ruta real de la app: la acción viaja como { type: 'OPS', kind, ...datos } y ningún dato puede llamarse type.
  const app = demoReducer(initialState(), {
    type: 'OPS',
    role: 'design',
    user: 'diseno',
    kind: 'DESIGN_NOTE',
    noteType: 'Referencia nueva',
    ref: 'F6248',
    text: 'Falda short jean',
  });
  assert.equal(app.operations.designNotes[0].type, 'Referencia nueva');
});

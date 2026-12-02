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

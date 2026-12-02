import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialOperations,
  practiceOperations,
  normalizeOperations,
  operationsReducer as reduce,
  available,
  sizes,
  draftErrors,
  curve,
} from '../src/operationsModel.js';
import { colorKey } from '../src/colorInventory.js';
import { assignmentStatus } from '../src/productionModel.js';
import { demoReducer, initialState } from '../src/model.js';
const act = (s, role, kind, args = {}) => reduce(s, { role, kind, ...args });
test('same reference in two colors reserves, packs and corrects independently', () => {
  let s = practiceOperations();
  assert.equal(draftErrors(s.draft).length, 0);
  s = act(s, 'sales', 'SUBMIT');
  const o = s.orders[0];
  assert.equal(o.lines[0].ref, o.lines[1].ref);
  assert.notEqual(o.lines[0].id, o.lines[1].id);
  s = act(s, 'sales', 'AUTHORIZE', { id: o.id });
  assert.equal(s.orders[0].status, 'En empaque');
  assert.equal(available(s, 'X6311', '4', 'Azul'), 3);
  assert.equal(available(s, 'X6311', '4', 'Rosa'), 4);
  assert.equal(
    act(s, 'warehouse', 'PACK', { id: o.id, ref: 'X6311', size: '4', quantity: 1 }),
    s,
    'ambiguous reference rejected',
  );
  s = act(s, 'warehouse', 'PACK', { id: o.id, lineId: o.lines[0].id, size: '4', quantity: 2 });
  assert.equal(s.colorStock.X6311.azul['4'], 3);
  assert.equal(s.colorStock.X6311.rosa['4'], 5);
  assert.equal(s.orders[0].lines[1].packed['4'], 0);
  s = act(s, 'warehouse', 'PACK', { id: o.id, lineId: o.lines[0].id, size: '4', quantity: 1 });
  assert.equal(s.colorStock.X6311.azul['4'], 4);
  assert.equal(available(s, 'X6311', '4', 'Azul'), 3);
  for (const ref of Object.keys(s.stock))
    for (const size of sizes)
      assert.equal(
        Object.values(s.colorStock[ref]).reduce((n, q) => n + (q[size] || 0), 0),
        s.stock[ref][size],
      );
});
test('different colors cannot substitute for shortages; duplicate normalized variants are rejected', () => {
  let s = practiceOperations();
  s.draft.lines[0].quantities['4'] = 6;
  s = act(s, 'sales', 'SUBMIT');
  assert.equal(act(s, 'sales', 'AUTHORIZE', { id: s.orders[0].id }), s);
  const d = practiceOperations().draft;
  d.lines[1].color = '  AZUL ';
  assert.ok(draftErrors(d).length);
  assert.equal(colorKey(' AZUL   Marino '), 'azul marino');
});
test('migration preserves shelf totals, named open reservations, draft, and runs once', () => {
  const old = initialOperations();
  delete old.colorVersion;
  delete old.colorStock;
  old.orders.find((o) => o.id === 'DEMO-872').lines[0].color = 'Azul';
  const stock = structuredClone(old.stock);
  const next = normalizeOperations(old);
  assert.deepEqual(next.stock, stock);
  assert.equal(available(next, 'S6207', '4', 'Azul'), 0);
  assert.equal(next.colorStock.S6207.azul['4'], 2);
  assert.equal(normalizeOperations(next), next);
  const before = next.stock.S6207['4'];
  const classified = act(next, 'warehouse', 'CLASSIFY_COLOR', { ref: 'S6207', color: 'Rosa', size: '4', quantity: 1 });
  assert.equal(classified.stock.S6207['4'], before);
  assert.equal(classified.colorStock.S6207.rosa['4'], 1);
  assert.equal(act(next, 'sales', 'CLASSIFY_COLOR', { ref: 'S6207', color: 'Rosa', size: '4', quantity: 1 }), next);
});
test('practice restart and reload retain original data and restore them exactly', () => {
  const original = initialState();
  original.operations.draft.client = 'Trabajo original';
  let s = demoReducer(original, { type: 'OPS_PRACTICE_START' });
  const backup = s.operationsBackup;
  assert.equal(backup, original.operations);
  assert.equal(demoReducer(s, { type: 'OPS_PRACTICE_START' }), s);
  s = demoReducer(s, { type: 'OPS', role: 'sales', kind: 'SUBMIT' });
  s = demoReducer(s, { type: 'OPS_PRACTICE_RESTART' });
  assert.equal(s.operationsBackup, backup);
  assert.equal(
    s.operations.orders.some((o) => o.id === '0625'),
    false,
  );
  s = JSON.parse(JSON.stringify(s));
  assert.equal(demoReducer(s, { type: 'RESET' }), s);
  s = demoReducer(s, { type: 'OPS_PRACTICE_END' });
  assert.deepEqual(s.operations, original.operations);
  assert.equal(s.operationsBackup, undefined);
});
test('production, reception and accounting states have distinct owners and exact blockers', () => {
  const s = initialOperations(),
    a = s.production.cuts.find((c) => c.id === '31').assignments[0];
  assert.equal(assignmentStatus(a).label, 'Producción terminada');
  assert.match(assignmentStatus(a).next, /20 prendas/);
  const o = a.outputs[0];
  o.receipt = { good: { ...curve(), 6: 8, 8: 10 }, repair: { ...curve(), 6: 2 }, promotion: curve() };
  assert.equal(assignmentStatus(a).label, 'Recibido con pendientes');
  assert.match(assignmentStatus(a).next, /2 prendas por corregir/);
  o.receipt.repair = curve();
  assert.equal(assignmentStatus(a).label, 'Recepción completa');
  a.bill = { code: 'TEST' };
  assert.equal(assignmentStatus(a).label, 'Cuenta preparada');
});

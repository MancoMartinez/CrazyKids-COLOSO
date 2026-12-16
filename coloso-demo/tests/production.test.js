import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialOperations,
  normalizeOperations,
  operationsReducer,
  curve,
  available,
  referenceDistribution,
} from '../src/operationsModel.js';
import { payable } from '../src/productionModel.js';
const act = (s, kind, args = {}, role = 'admin') => operationsReducer(s, { role, kind, ...args });
// Tarifas, cuentas y pagos de satélites: Administración con permiso de pagos (Yazmín o Martha).
const pay = (s, kind, args = {}, user = 'yazmin') => operationsReducer(s, { role: 'direction', user, kind, ...args });
const assignment = (s, id = '28') => s.production.cuts.find((c) => c.id === id).assignments[0];
const outputs = [
  { ref: 'J2530', color: 'Azul', finish: 'Bordado', quantities: { ...curve(0), 4: 50, 6: 50 } },
  { ref: 'J20901', color: 'Rosa', finish: 'Aplique', quantities: { ...curve(0), 8: 50 } },
];
const finish = (s) => act(s, 'PROD_FINISH', { cutId: '28', assignmentId: '28-A1', outputs });
test('one cut becomes multiple references conserving every size and snapshots rates', () => {
  let s = initialOperations();
  const args = { cutId: '28', assignmentId: '28-A1', outputs };
  assert.equal(act(s, 'PROD_FINISH', args, 'sales'), s);
  assert.equal(act(s, 'PROD_FINISH', { ...args, outputs: [outputs[0]] }), s);
  s = finish(s);
  assert.equal(assignment(s).outputs.length, 2);
  assert.equal(assignment(s).outputs[0].rate, 3500);
  assert.equal(act(s, 'PROD_FINISH', args), s);
  const provider = s.production.providers[0];
  s = act(s, 'PROD_PROVIDER', { provider: { ...provider, rates: { ...provider.rates, J2530: 9999 } } });
  assert.equal(s.production.providers[0].rates.J2530, 3500, 'Producción no cambia tarifas');
  s = pay(s, 'PROD_PROVIDER', { provider: { ...provider, rates: { ...provider.rates, J2530: 9999 } } });
  assert.equal(s.production.providers[0].rates.J2530, 9999);
  assert.equal(assignment(s).outputs[0].rate, 3500);
});
test('receiving and repairing preserves stock, holds payment, and prevents duplicate receipt or bill', () => {
  let s = finish(initialOperations());
  const provider = s.production.providers[0];
  s = act(s, 'PROD_PROVIDER', { provider: { ...provider, document: 'DEMO-ID' } });
  const args = {
    cutId: '28',
    assignmentId: '28-A1',
    outputId: '28-A1-1',
    verified: true,
    good: { ...curve(0), 4: 48, 6: 50 },
    repair: { ...curve(0), 4: 2 },
    promotion: curve(0),
  };
  assert.equal(act(s, 'PROD_RECEIVE', args), s);
  assert.equal(act(s, 'PROD_RECEIVE', { ...args, repair: curve(0) }, 'warehouse'), s);
  s = act(s, 'PROD_RECEIVE', args, 'warehouse');
  assert.equal(s.stock.J2530['4'], 48);
  assert.equal(act(s, 'PROD_RECEIVE', args, 'warehouse'), s);
  assert.equal(payable(assignment(s)), false);
  s = act(
    s,
    'PROD_RECEIVE',
    { ...args, outputId: '28-A1-2', good: { ...curve(0), 8: 50 }, repair: curve(0) },
    'warehouse',
  );
  assert.equal(pay(s, 'PROD_BILL', { cutId: '28', assignmentId: '28-A1' }), s);
  assert.equal(
    act(
      s,
      'PROD_REPAIR',
      { cutId: '28', assignmentId: '28-A1', outputId: '28-A1-1', size: '4', quantity: 3 },
      'warehouse',
    ),
    s,
  );
  s = act(
    s,
    'PROD_REPAIR',
    { cutId: '28', assignmentId: '28-A1', outputId: '28-A1-1', size: '4', quantity: 2 },
    'warehouse',
  );
  assert.equal(s.stock.J2530['4'], 50);
  assert.equal(payable(assignment(s)), true);
  assert.equal(act(s, 'PROD_BILL', { cutId: '28', assignmentId: '28-A1' }), s, 'Producción no prepara cuentas');
  assert.equal(
    pay(s, 'PROD_BILL', { cutId: '28', assignmentId: '28-A1' }, 'contabilidad'),
    s,
    'contabilidad solo consulta',
  );
  s = pay(s, 'PROD_BILL', { cutId: '28', assignmentId: '28-A1' });
  assert.equal(assignment(s).bill.total, 560000);
  assert.equal(pay(s, 'PROD_BILL', { cutId: '28', assignmentId: '28-A1' }), s);
  s = pay(s, 'PROD_PAY', { cutId: '28', assignmentId: '28-A1', part: 'total' });
  assert.equal(assignment(s).payments[0].amount, 560000);
  assert.equal(pay(s, 'PROD_PAY', { cutId: '28', assignmentId: '28-A1', part: 'total' }), s, 'no se paga dos veces');
});
test('cut assignment cannot overallocate and external maquila cannot use a regular satellite', () => {
  let s = initialOperations();
  s = act(s, 'PROD_ADVANCE', { cutId: '29' });
  s = act(s, 'PROD_ADVANCE', { cutId: '29' });
  const quantities = { ...curve(0), 6: 40, 8: 40, 10: 40 };
  assert.equal(act(s, 'PROD_ASSIGN', { cutId: '29', providerId: 'maq-1', quantities }), s);
  s = act(s, 'PROD_ASSIGN', { cutId: '29', providerId: 'sat-1', quantities });
  assert.equal(assignment(s, '29').providerId, 'sat-1');
  assert.equal(act(s, 'PROD_ASSIGN', { cutId: '29', providerId: 'sat-2', quantities }), s);
  assert.equal(act(s, 'PROD_CREATE', { cutId: '29', base: 'duplicate', origin: 'CK', quantities }), s);
  s = act(s, 'PROD_CREATE', { cutId: 'M-new', base: 'External', origin: 'Maquila externa', quantities });
  assert.equal(act(s, 'PROD_ASSIGN', { cutId: 'M-new', providerId: 'sat-1', quantities }), s);
  s = act(s, 'PROD_ASSIGN', { cutId: 'M-new', providerId: 'maq-1', quantities });
  assert.equal(assignment(s, 'M-new').providerId, 'maq-1');
});
test('migration preserves saved orders, draft, stock and already received legacy cut', () => {
  const old = initialOperations();
  delete old.production;
  old.workshop.received = { ...old.workshop.planned };
  old.stock.F6161['4'] = 86;
  old.draft.client = 'Unsaved customer';
  const next = normalizeOperations(old);
  assert.equal(next.stock.F6161['4'], 86);
  assert.equal(next.draft.client, 'Unsaved customer');
  assert.deepEqual(next.orders, old.orders);
  assert.ok(assignment(next, '592').outputs[0].receipt);
  assert.equal(normalizeOperations(next), next);
});
test('incomplete orders retain reservations and stay in reference distribution until resolved', () => {
  let s = initialOperations();
  const avail = available(s, 'S6207', '4');
  s = act(s, 'ISSUE', { id: 'DEMO-872', message: 'Faltan prendas' }, 'warehouse');
  assert.equal(s.orders.find((o) => o.id === 'DEMO-872').status, 'Incompleto');
  assert.equal(available(s, 'S6207', '4'), avail);
  assert.ok(referenceDistribution(s, 'S6207').rows.find((r) => r.order.id === 'DEMO-872'));
  s = act(s, 'ISSUE', { id: 'DEMO-872', message: '' }, 'warehouse');
  assert.equal(s.orders.find((o) => o.id === 'DEMO-872').status, 'En empaque');
});
test('promotion stays outside stock; reclassified garments enter stock only when corrected', () => {
  let s = finish(initialOperations());
  const args = {
    cutId: '28',
    assignmentId: '28-A1',
    outputId: '28-A1-1',
    good: { ...curve(), 4: 49, 6: 50 },
    repair: curve(),
    promotion: { ...curve(), 4: 1 },
  };
  assert.equal(act(s, 'PROD_RECEIVE', args, 'warehouse'), s);
  s = act(s, 'PROD_RECEIVE', { ...args, verified: true }, 'warehouse');
  assert.equal(s.stock.J2530['4'], 49);
  s = act(
    s,
    'PROD_RECLASSIFY',
    { cutId: '28', assignmentId: '28-A1', outputId: '28-A1-1', size: '4', quantity: 1 },
    'warehouse',
  );
  assert.equal(s.stock.J2530['4'], 49);
  assert.equal(assignment(s).outputs[0].receipt.repair['4'], 1);
  s = act(
    s,
    'PROD_REPAIR',
    { cutId: '28', assignmentId: '28-A1', outputId: '28-A1-1', size: '4', quantity: 1 },
    'warehouse',
  );
  assert.equal(s.stock.J2530['4'], 50);
  assert.equal(assignment(s).outputs[0].receipt.promotion['4'], 0);
});

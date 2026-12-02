import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, demoReducer as reduce, cartSummary, commercialStage, calculateImpact } from '../src/model.js';

test('clear hides the scenario and restart restores every demo value', () => {
  const dirty = {
    ...initialState(),
    step: 8,
    order: { code: 'test' },
    stock: { 'CK-1042': 0 },
    history: [{ id: 1 }],
    catalog: { 'CK-1042': { price: 99 } },
  };
  const empty = reduce(dirty, { type: 'CLEAR' });
  assert.equal(empty.empty, true);
  assert.equal(empty.order, null);
  assert.equal(empty.history.length, 0);
  assert.equal(empty.stock['CK-1042'], 120);
  assert.equal(reduce(empty, { type: 'QUALIFY' }), empty);
  assert.deepEqual(reduce(empty, { type: 'START' }), initialState());
  assert.deepEqual(reduce(dirty, { type: 'RESET' }), initialState());
});

test('reject out-of-order actions and qualify the wholesale profile only', () => {
  const s = initialState();
  for (const type of ['ORDER', 'PAY', 'SHIP', 'REPEAT']) assert.equal(reduce(s, { type, verified: true }), s);
  assert.equal(reduce({ ...s, profile: { ...s.profile, type: 'Por unidad' } }, { type: 'QUALIFY' }).step, 0);
  assert.equal(reduce({ ...s, profile: { ...s.profile, name: ' ' } }, { type: 'QUALIFY' }).step, 0);
});
test('validate the curve across sizes and colors and preserve price snapshots', () => {
  let s = reduce(reduce(initialState(), { type: 'QUALIFY' }), { type: 'SHARE' });
  s = reduce(s, { type: 'QUANTITY', key: 'CK-1042|Blanco|2', value: 3 });
  assert.equal(cartSummary(s.cart).valid, false);
  assert.equal(reduce(s, { type: 'ORDER' }).step, 2);
  s = reduce(s, { type: 'QUANTITY', key: 'CK-1042|Rosa|4', value: 3 });
  assert.equal(cartSummary(s.cart).total, 69000);
  assert.equal(cartSummary(s.cart).valid, true);
  s = reduce(s, { type: 'ORDER' });
  assert.equal(s.order.total, 69000);
  assert.equal(commercialStage(s), 2);
  assert.equal(reduce(s, { type: 'QUANTITY', key: 'CK-1042|Blanco|2', value: 50 }), s);
});
test('follow the full cycle with manual payment, packing guards, repeat and idempotency', () => {
  let s = initialState();
  for (const type of ['QUALIFY', 'SHARE']) s = reduce(s, { type });
  s = reduce(s, { type: 'FILL_CURVE', id: 'CK-1042' });
  s = reduce(s, { type: 'FILL_CURVE', id: 'CK-1120' });
  for (const type of ['ORDER', 'QUOTE', 'WAIT']) s = reduce(s, { type });
  assert.equal(s.order.total, 186600);
  assert.equal(s.order.units, 18);
  const noConsent = { ...s, consent: false };
  assert.equal(reduce(noConsent, { type: 'REMIND' }), noConsent);
  s = reduce(s, { type: 'REMIND' });
  assert.equal(reduce(s, { type: 'REMIND' }), s);
  s = reduce(s, { type: 'CONFIRM' });
  assert.equal(reduce(s, { type: 'PAY', verified: false }), s);
  s = reduce(s, { type: 'PAY', verified: true });
  assert.equal(commercialStage(s), 5);
  s = reduce(s, { type: 'PREPARE' });
  assert.equal(reduce(s, { type: 'SHIP' }), s);
  for (const id of ['CK-1042', 'CK-1120']) s = reduce(s, { type: 'PACK', id });
  s = reduce(s, { type: 'SHIP' });
  assert.equal(commercialStage(s), 5);
  s = reduce(s, { type: 'DELIVER' });
  s = reduce(s, { type: 'REPEAT' });
  assert.equal(s.step, 10);
  assert.equal(commercialStage(s), 6);
  assert.equal(s.order.code, 'CK-D2048');
  assert.equal(s.repeat.code, 'CK-D2049');
  assert.equal(s.repeat.status, 'Por validar');
  assert.equal(reduce(s, { type: 'REPEAT' }), s);
  assert.equal(s.history.length, 12);
  assert.deepEqual(reduce(s, { type: 'RESET' }), initialState());
});
test('calculate incremental contribution without conflating revenue and profit', () => {
  const base = { leads: 200, ticket: 500000, current: 20, lift: 3, margin: 30, monthly: 50000, investment: '' };
  const r = calculateImpact(base);
  assert.equal(r.extraOrders, 6);
  assert.equal(r.revenue, 3000000);
  assert.equal(r.contribution, 900000);
  assert.equal(r.net, 850000);
  assert.equal(r.payback, null);
  assert.equal(calculateImpact({ ...base, investment: 1700000 }).payback, 2);
  assert.equal(calculateImpact({ ...base, current: 99, lift: 3 }), null);
  assert.equal(calculateImpact({ ...base, margin: 110 }), null);
  assert.equal(calculateImpact({ ...base, margin: 0, investment: 100000 }).payback, null);
  assert.equal(calculateImpact({ ...base, leads: -1 }), null);
});

test('catalog updates preserve existing orders and integrations run once', () => {
  let s = initialState();
  s = reduce(s, { type: 'CATALOG_PRICE', id: 'CK-1042', value: 12000 });
  for (const type of ['QUALIFY', 'SHARE']) s = reduce(s, { type });
  s = reduce(s, { type: 'FILL_CURVE', id: 'CK-1042' });
  s = reduce(s, { type: 'ORDER' });
  assert.equal(s.order.total, 72000);
  s = reduce(s, { type: 'CATALOG_PRICE', id: 'CK-1042', value: 15000 });
  assert.equal(s.order.total, 72000);
  s = reduce(s, { type: 'ASSIGN', value: 'Camilo' });
  assert.equal(s.owner, 'Camilo');
  assert.equal(s.order.total, 72000);
  assert.equal(reduce(s, { type: 'RESERVE' }), s);
  for (const type of ['QUOTE', 'CONFIRM']) s = reduce(s, { type });
  s = reduce(s, { type: 'RESERVE' });
  assert.equal(s.stock['CK-1042'], 114);
  assert.equal(reduce(s, { type: 'RESERVE' }), s);
  s = reduce(s, { type: 'PAY', verified: true });
  assert.equal(reduce(s, { type: 'INVOICE' }), s);
  s = reduce(s, { type: 'SOFTWARE', value: 'ERP de ejemplo' });
  s = reduce(s, { type: 'INVOICE' });
  assert.equal(s.integration.invoice, 'DEMO-F2048');
  assert.equal(reduce(s, { type: 'INVOICE' }), s);
});

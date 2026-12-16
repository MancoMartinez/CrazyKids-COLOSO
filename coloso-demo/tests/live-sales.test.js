import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initialOperations,
  normalizeOperations,
  operationsReducer,
  liveSalesOperations,
  priceFor,
  orderTotal,
  sizes,
  curve,
} from '../src/operationsModel.js';
import { demoReducer, initialState } from '../src/model.js';
import { liveSteps, liveOrder } from '../src/liveSales.js';
import { salesIndicators } from '../src/salesMetrics.js';
const act = (s, kind, args = {}, user, role) =>
  operationsReducer(s, {
    kind,
    ...args,
    user,
    role: role || { martha: 'direction', adiela: 'sales', bodega: 'warehouse', 'local-2281': 'store' }[user] || 'sales',
  });
test('the order takes the price from the client list; without a price it keeps the illustrative value and says so', () => {
  let s = initialOperations();
  assert.ok(
    s.retail.articles.some((a) => a.ref === 'X6311' && !Object.keys(a.prices).length),
    'X6311 existe sin precio',
  );
  s = act(
    s,
    'DRAFT',
    { draft: { ...s.draft, lines: [{ ...s.draft.lines[0], quantities: { ...curve(), 6: 1 }, color: 'Azul' }] } },
    'adiela',
  );
  assert.deepEqual([s.draft.lines[0].price, s.draft.lines[0].priceList, s.draft.list], [25000, '', 'Mayorista 1']);
  s = act(
    s,
    'RETAIL_ARTICLE',
    {
      article: {
        code: 'X6311',
        ref: 'X6311',
        name: 'Camiseta niño',
        cost: 0,
        prices: { 'Mayorista 1': 26000, 'Mayorista 2': 30000 },
      },
    },
    'martha',
  );
  assert.equal(priceFor(s, 'X6311', 'Mayorista 1'), 26000);
  s = act(s, 'DRAFT', { draft: { ...s.draft, list: 'Mayorista 2' } }, 'adiela');
  assert.deepEqual([s.draft.lines[0].price, s.draft.lines[0].priceList], [30000, 'Mayorista 2']);
  s = act(s, 'DRAFT', { draft: { ...s.draft, list: 'Detal', client: 'A', city: 'B', address: 'C' } }, 'adiela');
  assert.equal(s.draft.lines[0].priceList, '');
  s = act(s, 'DRAFT', { draft: { ...s.draft, list: 'Mayorista 1' } }, 'adiela');
  s = act(s, 'SUBMIT', {}, 'adiela');
  assert.equal(orderTotal(s.orders[0]), 26000);
  assert.equal(normalizeOperations(s), s);
});
test('live sales demo: backup, clean data, one order from price to dispatch, store sale and restock', () => {
  let d = { ...initialState(), operations: initialOperations() };
  d.operations = { ...d.operations, draft: { ...d.operations.draft, client: 'Mi borrador' } };
  d = demoReducer(d, { type: 'OPS_LIVE_START' });
  assert.equal(d.operationsBackup.draft.client, 'Mi borrador');
  assert.equal(d.liveSales.step, 0);
  let s = d.operations;
  const live = d.liveSales,
    done = () => liveSteps.map((x) => (x.done ? !!x.done(s, live) : null));
  assert.deepEqual(
    done().filter((x) => x),
    [],
  );
  s = act(
    s,
    'RETAIL_ARTICLE',
    { article: { code: 'X6311', ref: 'X6311', name: 'Camiseta niño', cost: 0, prices: { 'Mayorista 1': 25000 } } },
    'martha',
  );
  s = act(
    s,
    'RETAIL_CLIENT',
    {
      client: {
        name: 'Boutique Arcoíris',
        legalName: 'Arcoíris SAS',
        taxId: '900111',
        phone: '',
        city: 'Montería',
        address: 'Calle 1',
        list: 'Mayorista 1',
      },
    },
    'adiela',
  );
  const q = { ...curve(), 6: 1, 8: 1, 10: 2, 12: 2, 14: 2, 16: 2 };
  s = act(
    s,
    'DRAFT',
    {
      draft: {
        ...s.draft,
        client: 'Boutique Arcoíris',
        city: 'Montería',
        address: 'Calle 1',
        list: 'Mayorista 1',
        lines: [
          { ...s.draft.lines[0], color: 'Azul', quantities: q },
          { ...s.draft.lines[0], id: undefined, color: 'Rosa', quantities: q },
        ],
      },
    },
    'adiela',
  );
  s = act(s, 'SUBMIT', {}, 'adiela');
  const o = liveOrder(s, live);
  assert.equal(o.client, 'Boutique Arcoíris');
  assert.equal(orderTotal(o), 20 * 25000);
  s = act(s, 'AUTHORIZE', { id: o.id }, 'adiela');
  assert.equal(liveOrder(s, live).status, 'En empaque');
  for (const l of liveOrder(s, live).lines)
    for (const size of sizes)
      if (l.quantities[size])
        s = act(s, 'PACK', { id: o.id, lineId: l.id, size, quantity: l.quantities[size] }, 'bodega');
  s = act(s, 'PICKER', { id: o.id, value: 'Paola' }, 'bodega');
  s = act(s, 'SHIP', { id: o.id, packages: 2, verified: true }, 'bodega');
  assert.equal(liveOrder(s, live).status, 'Despachado');
  s = act(
    s,
    'RETAIL_SALE',
    {
      sale: {
        storeId: '2281',
        list: 'Mayorista 1',
        seller: 'Caja',
        client: { name: '', taxId: '', phone: '', address: '' },
        lines: [{ ref: 'F6248', qty: 2 }],
        rebate: 0,
        discountPct: 0,
      },
    },
    'local-2281',
  );
  s = act(s, 'RETAIL_RESTOCK_REQUEST', { storeId: '2281', requestedBy: 'Karen' }, 'local-2281');
  s = act(s, 'RETAIL_RESTOCK_APPROVE', { id: 'SUR-1' }, 'adiela');
  s = act(
    s,
    'RETAIL_RESTOCK_SHIP',
    {
      id: 'SUR-1',
      by: 'Luz',
      lonas: 1,
      sent: Object.fromEntries(s.retail.restocks[0].lines.map((l) => [l.ref, l.qty])),
    },
    'bodega',
  );
  assert.deepEqual(
    done().filter((x) => x === false),
    [],
    'todos los pasos con verificación quedan registrados',
  );
  const k = salesIndicators(s);
  assert.equal(k.timed, 1);
  assert.ok(k.refs.find((r) => r.ref === 'X6311').shipped === 20);
  assert.equal(k.stores[0].count, 1);
  d = demoReducer({ ...d, operations: s }, { type: 'OPS_LIVE_STEP', index: 5 });
  assert.equal(d.liveSales.step, 5);
  d = demoReducer(d, { type: 'OPS_PRACTICE_END' });
  assert.equal(d.liveSales, undefined);
  assert.equal(d.operations.draft.client, 'Mi borrador');
});
test('restarting the live demo keeps the original backup', () => {
  let d = {
    ...initialState(),
    operations: { ...initialOperations(), draft: { ...initialOperations().draft, client: 'Original' } },
  };
  d = demoReducer(d, { type: 'OPS_LIVE_START' });
  d = demoReducer(d, { type: 'OPS_LIVE_START' });
  assert.equal(d.operationsBackup.draft.client, 'Original');
  assert.equal(liveSalesOperations().colorStock.X6311.azul['6'], 5);
});

test('sales indicators filter by day, week, month and year', async () => {
  const { periodRange, shiftAnchor, salesIndicators } = await import('../src/salesMetrics.js');
  const { initialOperations } = await import('../src/operationsModel.js');
  assert.deepEqual(periodRange('week', '2026-12-03'), { from: '2026-11-30', to: '2026-12-06' }, 'lunes a domingo');
  assert.deepEqual(periodRange('month', '2026-02-10'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(periodRange('year', '2026-12-03'), { from: '2026-01-01', to: '2026-12-31' });
  assert.equal(periodRange('all', '2026-12-03'), null);
  assert.equal(shiftAnchor('month', '2026-01-31', 1), '2026-02-01');
  const s = initialOperations(),
    all = salesIndicators(s).orders.length,
    none = salesIndicators(s, { from: '1999-01-01', to: '1999-12-31' }).orders.length;
  assert.ok(all > 0);
  assert.equal(none, 0);
});

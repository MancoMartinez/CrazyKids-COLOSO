import test from 'node:test';
import assert from 'node:assert/strict';
import { initialOperations, operationsReducer } from '../src/operationsModel.js';
import { defaultAssumptions, monthlySeries, cashFlow, simulate, PRESETS, lastMonths } from '../src/panelModel.js';

const act = (s, kind, args, user) => operationsReducer(s, { role: 'direction', kind, user, ...args });

test('el panel estima con los cortes reales y respeta lo que Martha registra', () => {
  let s = initialOperations();
  const a = defaultAssumptions(s.retail);
  assert.ok(a.price > 0 && a.price % 1000 === 0, 'precio promedio de la lista mayorista, de mil en mil');
  const [m] = monthlySeries(s, a, ['2026-05']);
  assert.ok(m.made > 0 && m.sales > 0 && m.source === 'estimado');
  assert.equal(
    act(s, 'RETAIL_MONTH', { month: '2026-05', sales: 100, cost: 40 }, 'contabilidad'),
    s,
    'contabilidad consulta',
  );
  s = act(s, 'RETAIL_MONTH', { month: '2026-05', sales: 250000000, cost: 150000000, note: 'World Office' }, 'martha');
  const [r] = monthlySeries(s, a, ['2026-05']);
  assert.deepEqual([r.sales, r.margin, r.source], [250000000, 100000000, 'registrado']);
  s = act(s, 'RETAIL_MONTH', { month: '2026-05', remove: true }, 'martha');
  assert.equal(monthlySeries(s, a, ['2026-05'])[0].source, 'estimado');
  s = act(s, 'RETAIL_PANEL', { settings: { ...a, sold: 70 } }, 'martha');
  assert.equal(defaultAssumptions(s.retail).sold, 70);
});

test('la simulación sube ventas con precio y caja con cobro; el flujo de caja suma lo vencido en la primera semana', () => {
  const s = initialOperations();
  const a = defaultAssumptions(s.retail);
  const up = simulate(s, a, { ...PRESETS.Base, priceUp: 10 });
  assert.ok(up.sim.sales > up.base.sales);
  const flow = cashFlow(s, a, PRESETS.Base, 8);
  assert.equal(flow.rows.length, 8);
  assert.ok(flow.rows[0].outflow > 0, 'remisiones vencidas esta semana');
  const pay = cashFlow(s, a, { ...PRESETS.Base, payOverdue: 0 }, 8);
  assert.ok(pay.rows[0].outflow < flow.rows[0].outflow);
  assert.equal(lastMonths(3, new Date(2026, 0, 15)).join(), '2025-11,2025-12,2026-01');
});

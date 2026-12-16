import test from 'node:test';
import assert from 'node:assert/strict';
import { carteraGrid, satelliteStats } from '../src/adminStatsModel.js';
import { initialOperations } from '../src/operationsModel.js';

test('la cartera de remisiones se agrupa por proveedor y por días vencidos; las canceladas no cuentan', () => {
  const now = Date.parse('2026-12-15');
  const rows = carteraGrid(
    [
      { supplier: 'A', status: 'DEBE', value: 100, due: '2026-12-20' },
      { supplier: 'A', status: 'DEBE', value: 50, due: '2026-12-01' },
      { supplier: 'A', status: 'DEBE', value: 70, due: '2026-08-01' },
      { supplier: 'B', status: 'CANCELADO', value: 999, due: '2026-01-01' },
      { supplier: 'C', status: 'DEBE', value: 30, due: '2026-10-01' },
    ],
    now,
  );
  assert.deepEqual(
    rows.map((r) => [r.supplier, r.total]),
    [
      ['A', 220],
      ['C', 30],
    ],
  );
  assert.deepEqual(rows[0].cells, { current: 100, d30: 50, d90p: 70 });
  assert.deepEqual(rows[1].cells, { d90: 30 });
});

test('cada satélite tiene tarifa promedio, días afuera y faltantes con los datos reales', () => {
  const s = initialOperations();
  const rows = satelliteStats(s.production, Date.parse('2026-12-15'));
  assert.ok(rows.length > 10);
  assert.ok(
    rows.some((r) => r.rate > 0),
    'hay tarifas',
  );
  assert.ok(
    rows.some((r) => r.age > 0),
    'hay trabajo afuera con días',
  );
  assert.ok(rows.every((r) => r.shortPct == null || (r.shortPct >= 0 && r.shortPct <= 100)));
});

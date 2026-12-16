// Cálculos de los paneles de Administración (15 dic): estadísticas por satélite y cartera de remisiones.
import { realData, satelliteControl, assignmentAmount } from './productionModel.js';
import { sum } from './operationsModel.js';

const DAY = 86400000;
export const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
export const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : null);
const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();

// Cada satélite: tarifa promedio (Excel de tarifas y referencias finales en COLOSO), lo que lleva afuera y cuánto
// tiempo, faltantes de SEGUIMIENTO 2026 e imperfectos de lo que Bodega recibe en COLOSO.
export function satelliteStats(p, now = today()) {
  const rates = new Map();
  for (const [name, , rate] of realData.rates || [])
    if (rate > 0) (rates.get(norm(name)) || rates.set(norm(name), []).get(norm(name))).push(rate);
  return satelliteControl(p).map((row) => {
    const work = p.cuts.flatMap((c) => c.assignments.filter((a) => a.providerId === row.id).map((a) => ({ c, a })));
    const own = work.flatMap(({ a }) => a.outputs.filter((o) => o.rate > 0));
    const ownUnits = own.reduce((n, o) => n + sum(o.quantities), 0),
      ownValue = own.reduce((n, o) => n + sum(o.quantities) * o.rate, 0);
    const sheet = rates.get(norm(row.name)) || [];
    const rate = ownUnits
      ? Math.round(ownValue / ownUnits)
      : sheet.length
        ? Math.round(sheet.reduce((a, b) => a + b, 0) / sheet.length)
        : null;
    const ages = work
      .filter(({ a }) => a.stage === 'Satélite')
      .map(({ c, a }) => Date.parse(a.dates?.['Satélite'] || c.date || ''))
      .filter((t) => t && t <= now)
      .map((t) => (now - t) / DAY);
    let checked = 0,
      bad = 0;
    for (const { a } of work)
      for (const o of a.outputs || [])
        if (o.receipt) {
          checked += sum(o.quantities);
          bad += sum(o.receipt.repair || {}) + sum(o.receipt.promotion || {});
        }
    return {
      ...row,
      rate,
      rateSource: ownUnits ? 'COLOSO' : sheet.length ? 'Tarifas 2026' : null,
      value: work.reduce((n, { a }) => n + assignmentAmount(a), 0),
      age: ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : null,
      // «Faltante» tal como lo lleva SEGUIMIENTO 2026 (columna faltante sobre enviado).
      shortPct: pct(Math.max(0, row.short), row.sent),
      imperfectPct: pct(bad, checked),
      checked,
    };
  });
}

// Cartera de remisiones de proveedores (REMISIONES 2026): lo que está en «DEBE», por proveedor y por cuánto lleva
// vencido. Cada celda se colorea según su peso en la deuda total.
export const AGE_BUCKETS = [
  ['current', 'Por vencer', (d) => d <= 0],
  ['d30', '1 a 30 días', (d) => d > 0 && d <= 30],
  ['d60', '31 a 60', (d) => d > 30 && d <= 60],
  ['d90', '61 a 90', (d) => d > 60 && d <= 90],
  ['d90p', 'Más de 90', (d) => d > 90],
];
export function carteraGrid(bills, now = today()) {
  const rows = new Map();
  for (const b of bills.filter((x) => x.status === 'DEBE' && x.value > 0)) {
    const due = Date.parse(b.due || '') || Date.parse(b.date || '');
    const late = due ? Math.floor((now - due) / DAY) : 0;
    const bucket = AGE_BUCKETS.find(([, , f]) => f(late))[0];
    const row = rows.get(b.supplier) || { supplier: b.supplier, total: 0, n: 0, cells: {} };
    row.total += b.value;
    row.n++;
    row.cells[bucket] = (row.cells[bucket] || 0) + b.value;
    rows.set(b.supplier, row);
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

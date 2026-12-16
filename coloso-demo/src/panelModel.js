// Panel de Martha (15 dic): finanzas y producción con simulación. Mezcla tres fuentes y las marca:
//   real       → cortes 2026 (prendas por mes), remisiones por pagar, cartera de mayoristas, satélites.
//   registrado → ventas y costos del mes que Martha escribe en el panel.
//   estimado   → prendas del mes × % vendido × precio promedio, con los supuestos que Martha ajusta.
import { realData, assignmentAmount, paidAmount, boardStations, cutStations } from './productionModel.js';
import { sum, paymentState } from './operationsModel.js';

const DAY = 86400000;
export const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const monthLabel = (k) => `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`;

// Supuestos por defecto. El precio sale del promedio real de la lista mayorista; lo demás es supuesto editable.
export function defaultAssumptions(retail) {
  const list = retail.lists.find((l) => /mayor/i.test(l)) || retail.lists[0];
  const prices = retail.articles.map((a) => a.prices?.[list]).filter((n) => n > 0);
  return {
    price: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length / 1000) * 1000 : 35000,
    sold: 85,
    costPct: 60,
    cash: 50000000,
    ...(retail.panel || {}),
  };
}

// Prendas cortadas por mes, de CORTES 2026 y de los cortes registrados en COLOSO.
export function unitsByMonth(p) {
  const out = {};
  for (const c of p.cuts) {
    if (c.companion || !/^\d{4}-\d\d/.test(c.date || '')) continue;
    const k = c.date.slice(0, 7);
    out[k] = (out[k] || 0) + sum(c.quantities);
  }
  return out;
}

export function lastMonths(n, now = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

// Serie mensual: lo registrado por Martha manda; si no hay, se estima con los supuestos.
export function monthlySeries(ops, a, months, lever = {}) {
  const units = unitsByMonth(ops.production),
    reg = ops.retail.monthly || {};
  const price = a.price * (1 + (lever.priceUp || 0) / 100),
    sold = Math.min(100, a.sold + (lever.recovered || 0)) / 100;
  return months.map((k) => {
    const made = units[k] || 0;
    const r = reg[k];
    const est = Math.round(made * sold * price);
    const sales = r ? r.sales : est,
      cost = r ? r.cost : Math.round(made * sold * a.price * (a.costPct / 100));
    return { k, label: monthLabel(k), made, sales, cost, margin: sales - cost, source: r ? 'registrado' : 'estimado' };
  });
}

// Flujo de caja de las próximas semanas con lo que ya se sabe: remisiones de proveedores por fecha de vencimiento
// (lo vencido cae en la primera semana), cuentas de satélites listas para pagar, y la cartera de mayoristas que se
// espera cobrar (el % lo pone la simulación).
export function cashFlow(ops, a, lever = {}, weeks = 8, now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  const rows = Array.from({ length: weeks }, (_, i) => ({
    i,
    label: i === 0 ? 'Esta semana' : `Sem ${i + 1}`,
    inflow: 0,
    outflow: 0,
  }));
  const payShare = (lever.payOverdue ?? 100) / 100;
  for (const b of realData.bills.filter((x) => x.status === 'DEBE')) {
    const due = Date.parse(b.due || b.date || '');
    const w = !due || due < t0 ? 0 : Math.floor((due - t0) / (7 * DAY));
    if (w >= weeks) continue;
    rows[w].outflow += w === 0 && (!due || due < t0) ? Math.round(b.value * payShare) : b.value;
  }
  for (const c of ops.production.cuts)
    for (const x of c.assignments) {
      const owed = assignmentAmount(x) - paidAmount(x);
      if (x.bill && owed > 0) rows[0].outflow += owed;
    }
  const receivable = ops.orders.filter((o) => o.status !== 'Devuelto').reduce((n, o) => n + paymentState(o).due, 0);
  const collect = Math.round(receivable * ((lever.collect ?? 50) / 100));
  // La cartera cobrada se reparte en las primeras cuatro semanas.
  for (let i = 0; i < Math.min(4, weeks); i++) rows[i].inflow += Math.round(collect / 4);
  // Ventas de las semanas que vienen: el promedio de los últimos meses con ventas, dividido en 4 semanas.
  const recent = monthlySeries(ops, a, lastMonths(6, new Date(now)), lever).filter((m) => m.sales > 0);
  const monthly = recent.length ? recent.reduce((n, m) => n + m.sales, 0) / recent.length : 0;
  const weekly = Math.round(monthly / 4);
  for (const r of rows) r.inflow += weekly;
  let balance = a.cash;
  for (const r of rows) {
    balance += r.inflow - r.outflow;
    r.balance = balance;
  }
  return { rows, receivable, collect };
}

// Lo que pasa en producción hoy: cortes y prendas por estación, y lo que sigue afuera en satélites.
export function productionNow(p) {
  const st = Object.fromEntries(boardStations.map(([k, l]) => [k, { k, label: l, cuts: 0, units: 0 }]));
  for (const c of p.cuts.filter((x) => !x.companion))
    for (const k of cutStations(c)) {
      st[k].cuts++;
      st[k].units += sum(c.quantities);
    }
  let outside = 0;
  for (const c of p.cuts)
    for (const x of c.assignments)
      if (x.stage === 'Satélite') {
        const sent = x.track?.sent ?? sum(x.quantities),
          back = Math.min(sent, x.track?.back || 0);
        outside += Math.max(0, sent - back);
      }
  return { stations: Object.values(st), outside };
}

// Cuánto suma cada palanca frente al escenario base, en un año de producción como la de los últimos 12 meses.
export function simulate(ops, a, lever) {
  const months = lastMonths(12);
  const base = monthlySeries(ops, a, months),
    sim = monthlySeries(ops, a, months, lever);
  const tot = (l, k) => l.reduce((n, r) => n + r[k], 0);
  const { outside } = productionNow(ops.production);
  // Días menos en satélite: las prendas afuera llegan antes; su costo deja de estar inmovilizado esos días.
  const unitCost = a.price * (a.costPct / 100);
  const freed = Math.round(outside * unitCost * Math.min(1, (lever.fasterDays || 0) / 30));
  const flowBase = cashFlow(ops, a, { collect: 50, payOverdue: 100 }),
    flowSim = cashFlow(ops, a, lever);
  return {
    base: { sales: tot(base, 'sales'), margin: tot(base, 'margin') },
    sim: { sales: tot(sim, 'sales'), margin: tot(sim, 'margin') },
    freed,
    cashBase: flowBase.rows.at(-1).balance,
    cashSim: flowSim.rows.at(-1).balance,
    series: { base, sim },
    flow: flowSim,
  };
}

export const PRESETS = {
  Conservador: { priceUp: 0, recovered: 0, fasterDays: 0, collect: 30, payOverdue: 100 },
  Base: { priceUp: 0, recovered: 0, fasterDays: 0, collect: 50, payOverdue: 100 },
  Optimista: { priceUp: 5, recovered: 3, fasterDays: 10, collect: 80, payOverdue: 60 },
};

import { orderUnits, orderTotal } from './operationsModel.js';
// Indicadores de ventas calculados con lo registrado en COLOSO. Primer avance del «Tablero de indicadores» del board.
const statuses = ['En revisión', 'En empaque', 'Incompleto', 'Despachado', 'Devuelto'];
const when = (ops, id, start) => ops.history.find((h) => h.id === id && h.text?.startsWith(start))?.time;
// Filtro de fechas del tablero (28 nov): día, semana (lunes a domingo), mes, año o todo. Fechas en texto AAAA-MM-DD.
const iso = (d) => d.toISOString().slice(0, 10);
export function periodRange(period, anchor) {
  if (period === 'all' || !/^\d{4}-\d\d-\d\d$/.test(anchor || '')) return null;
  const d = new Date(`${anchor}T12:00:00Z`),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  if (period === 'day') return { from: anchor, to: anchor };
  if (period === 'week') {
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const sunday = new Date(monday);
    sunday.setUTCDate(monday.getUTCDate() + 6);
    return { from: iso(monday), to: iso(sunday) };
  }
  if (period === 'month')
    return { from: iso(new Date(Date.UTC(y, m, 1, 12))), to: iso(new Date(Date.UTC(y, m + 1, 0, 12))) };
  if (period === 'year') return { from: `${y}-01-01`, to: `${y}-12-31` };
  return null;
}
export function shiftAnchor(period, anchor, step) {
  const d = new Date(`${anchor}T12:00:00Z`);
  if (period === 'day') d.setUTCDate(d.getUTCDate() + step);
  if (period === 'week') d.setUTCDate(d.getUTCDate() + 7 * step);
  if (period === 'month') d.setUTCMonth(d.getUTCMonth() + step, 1);
  if (period === 'year') d.setUTCFullYear(d.getUTCFullYear() + step);
  return iso(d);
}
const within = (range, date) => !range || (!!date && date.slice(0, 10) >= range.from && date.slice(0, 10) <= range.to);
export function salesIndicators(ops, range = null) {
  const orders = ops.orders.filter((o) => (o.seller === 'Adiela' || o.example || o.source) && within(range, o.date));
  const remissions = ops.retail.remissions.filter((r) => within(range, r.at));
  const byStatus = statuses.map((s) => {
    const rows = orders.filter((o) => o.status === s);
    return {
      status: s,
      count: rows.length,
      units: rows.reduce((n, o) => n + orderUnits(o), 0),
      value: rows.reduce((n, o) => n + orderTotal(o), 0),
    };
  });
  const refs = {};
  const add = (ref, name, k, u, v) => {
    refs[ref] ??= { ref, name, orderUnits: 0, orderValue: 0, shipped: 0, storeUnits: 0, storeValue: 0 };
    refs[ref][k] += u;
    if (v != null) refs[ref][k === 'storeUnits' ? 'storeValue' : 'orderValue'] += v;
  };
  for (const o of orders.filter((o) => o.status !== 'Devuelto'))
    for (const l of o.lines) {
      const u = Object.values(l.quantities).reduce((a, b) => a + b, 0);
      add(l.ref, l.name, 'orderUnits', u, u * l.price);
      refs[l.ref].shipped += o.status === 'Despachado' ? Object.values(l.packed).reduce((a, b) => a + b, 0) : 0;
    }
  for (const r of remissions) for (const l of r.lines) add(l.ref, l.name, 'storeUnits', l.qty, l.qty * l.price);
  const times = orders
    .map((o) => {
      const a = when(ops, o.id, 'Adiela envió'),
        b = when(ops, o.id, 'Bodega cerró');
      return a && b ? (Date.parse(b) - Date.parse(a)) / 864e5 : null;
    })
    .filter((x) => x != null && x >= 0);
  const stores = ops.retail.stores.map((s) => {
    const rows = remissions.filter((r) => r.storeId === s.id);
    return {
      name: s.name,
      count: rows.length,
      units: rows.reduce((n, r) => n + r.units, 0),
      total: rows.reduce((n, r) => n + r.total, 0),
    };
  });
  const clients = {};
  for (const o of orders.filter((o) => o.status !== 'Devuelto')) {
    clients[o.client] ??= { client: o.client, count: 0, units: 0, value: 0, last: o.status };
    const c = clients[o.client];
    c.count++;
    c.units += orderUnits(o);
    c.value += orderTotal(o);
  }
  return {
    orders,
    byStatus,
    refs: Object.values(refs).sort((a, b) => b.orderUnits + b.storeUnits - (a.orderUnits + a.storeUnits)),
    avgDays: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
    timed: times.length,
    stores,
    clients: Object.values(clients).sort((a, b) => b.value - a.value),
  };
}

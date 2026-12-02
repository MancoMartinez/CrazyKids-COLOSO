import { orderUnits, orderTotal } from './operationsModel.js';
// Indicadores de ventas calculados con lo registrado en COLOSO. Primer avance del «Tablero de indicadores» del board.
const statuses = ['En revisión', 'En empaque', 'Incompleto', 'Despachado', 'Devuelto'];
const when = (ops, id, start) => ops.history.find((h) => h.id === id && h.text?.startsWith(start))?.time;
export function salesIndicators(ops) {
  const orders = ops.orders.filter((o) => o.seller === 'Adiela' || o.example || o.source);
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
  for (const r of ops.retail.remissions)
    for (const l of r.lines) add(l.ref, l.name, 'storeUnits', l.qty, l.qty * l.price);
  const times = orders
    .map((o) => {
      const a = when(ops, o.id, 'Adiela envió'),
        b = when(ops, o.id, 'Bodega cerró');
      return a && b ? (Date.parse(b) - Date.parse(a)) / 864e5 : null;
    })
    .filter((x) => x != null && x >= 0);
  const stores = ops.retail.stores.map((s) => {
    const rows = ops.retail.remissions.filter((r) => r.storeId === s.id);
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

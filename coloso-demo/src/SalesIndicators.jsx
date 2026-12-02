import React from 'react';
import { PageHead, Empty } from './ui/work.jsx';
import { money } from './model.js';

import { salesIndicators } from './salesMetrics.js';
const days = (d) =>
  d == null
    ? 'Sin datos'
    : d * 24 < 1
      ? 'Menos de 1 h'
      : d < 1
        ? `${Math.round(d * 24)} h`
        : `${d.toLocaleString('es-CO', { maximumFractionDigits: 1 })} días`;
export default function SalesIndicators({ ops }) {
  const k = salesIndicators(ops),
    open = k.byStatus.filter((s) => ['En revisión', 'En empaque', 'Incompleto'].includes(s.status)),
    shipped = k.byStatus.find((s) => s.status === 'Despachado'),
    store = k.stores.reduce((a, s) => ({ count: a.count + s.count, total: a.total + s.total }), { count: 0, total: 0 });
  return (
    <>
      <PageHead
        title="Indicadores de ventas"
        description="Pedidos, ventas por referencia y por local, y tiempo de envío a despacho, con lo registrado en COLOSO."
      />
      <div className="adm-tiles">
        <Tile
          label="Pedidos en curso"
          value={open.reduce((n, s) => n + s.count, 0)}
          note={money(open.reduce((n, s) => n + s.value, 0))}
        />
        <Tile
          label="Pedidos despachados"
          value={shipped.count}
          note={`${shipped.units} prendas · ${money(shipped.value)}`}
        />
        <Tile label="Remisiones de locales" value={store.count} note={money(store.total)} />
        <Tile
          label="De envío a revisión a despacho"
          value={days(k.avgDays)}
          note={k.timed ? `Promedio de ${k.timed} pedidos` : 'Aún no hay pedidos con ambas fechas'}
        />
      </div>
      <section className="production-panel">
        <h2>Pedidos por estado</h2>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Pedidos</th>
                <th>Prendas</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {k.byStatus.map((s) => (
                <tr key={s.status}>
                  <td>
                    <strong>{s.status}</strong>
                  </td>
                  <td>{s.count}</td>
                  <td>{s.units}</td>
                  <td>{money(s.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="production-panel">
        <h2>Ventas por referencia</h2>
        {k.refs.length ? (
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Referencia</th>
                  <th>Prendas en órdenes de pedido</th>
                  <th>Ya despachadas</th>
                  <th>Valor de órdenes</th>
                  <th>Prendas en locales</th>
                  <th>Valor en locales</th>
                </tr>
              </thead>
              <tbody>
                {k.refs.map((r) => (
                  <tr key={r.ref}>
                    <td>
                      <strong>{r.ref}</strong>
                      <small>{r.name}</small>
                    </td>
                    <td>{r.orderUnits}</td>
                    <td>{r.shipped}</td>
                    <td>{money(r.orderValue)}</td>
                    <td>{r.storeUnits}</td>
                    <td>{money(r.storeValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Sin ventas registradas">Aparecen al guardar órdenes de pedido o remisiones.</Empty>
        )}
      </section>
      <section className="production-panel">
        <h2>Ventas por local</h2>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Local</th>
                <th>Remisiones</th>
                <th>Prendas</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {k.stores.map((s) => (
                <tr key={s.name}>
                  <td>
                    <strong>{s.name}</strong>
                  </td>
                  <td>{s.count}</td>
                  <td>{s.units}</td>
                  <td>{money(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="production-panel">
        <h2>Pedidos por cliente</h2>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Pedidos</th>
                <th>Prendas</th>
                <th>Valor</th>
                <th>Último estado</th>
              </tr>
            </thead>
            <tbody>
              {k.clients.slice(0, 15).map((c) => (
                <tr key={c.client}>
                  <td>
                    <strong>{c.client}</strong>
                  </td>
                  <td>{c.count}</td>
                  <td>{c.units}</td>
                  <td>{money(c.value)}</td>
                  <td>{c.last}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="wk-caption">
        Incluye los pedidos de ejemplo, que son ilustrativos. El tiempo de despacho cuenta solo pedidos enviados y
        despachados dentro de COLOSO. Faltan del board: cortes en proceso, imperfectos y tiempos por satélite.
      </p>
    </>
  );
}
function Tile({ label, value, note }) {
  return (
    <div className="adm-tile">
      <small>{label}</small>
      <strong>{value}</strong>
      {note && <span>{note}</span>}
    </div>
  );
}

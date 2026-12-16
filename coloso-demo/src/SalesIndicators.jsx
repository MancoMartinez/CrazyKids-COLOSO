import React, { useState } from 'react';
import { PageHead, Empty } from './ui/work.jsx';
import { money } from './model.js';

import { salesIndicators, periodRange, shiftAnchor } from './salesMetrics.js';
import { today } from './operationsModel.js';
import Odometer from './ui/Odometer.jsx';
const days = (d) =>
  d == null
    ? 'Sin datos'
    : d * 24 < 1
      ? 'Menos de 1 h'
      : d < 1
        ? `${Math.round(d * 24)} h`
        : `${d.toLocaleString('es-CO', { maximumFractionDigits: 1 })} días`;
const PERIODS = [
  ['day', 'Día'],
  ['week', 'Semana'],
  ['month', 'Mes'],
  ['year', 'Año'],
  ['all', 'Todo'],
];
const longDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
function rangeText(period, range) {
  if (!range) return 'Todo lo registrado';
  if (period === 'day') return longDate(range.from);
  if (period === 'year') return `Año ${range.from.slice(0, 4)}`;
  if (period === 'month')
    return new Date(`${range.from}T12:00:00Z`).toLocaleDateString('es-CO', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  return `${longDate(range.from)} al ${longDate(range.to)}`;
}
export default function SalesIndicators({ ops }) {
  const [period, setPeriod] = useState('all'),
    [anchor, setAnchor] = useState(today()),
    range = periodRange(period, anchor);
  const k = salesIndicators(ops, range),
    open = k.byStatus.filter((s) => ['En revisión', 'En empaque', 'Incompleto'].includes(s.status)),
    shipped = k.byStatus.find((s) => s.status === 'Despachado'),
    store = k.stores.reduce((a, s) => ({ count: a.count + s.count, total: a.total + s.total }), { count: 0, total: 0 });
  return (
    <>
      <PageHead
        title="Indicadores de ventas"
        description="Pedidos, ventas por referencia y por local, y tiempo de envío a despacho, con lo registrado en COLOSO."
      />
      <div className="period-bar" role="group" aria-label="Periodo de los indicadores">
        <div className="period-seg">
          {PERIODS.map(([p, l]) => (
            <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>
              {l}
            </button>
          ))}
        </div>
        {period !== 'all' && (
          <div className="period-nav">
            <button
              className="wk-icon-button"
              aria-label="Periodo anterior"
              onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}
            >
              ‹
            </button>
            <input
              type="date"
              value={anchor}
              onChange={(e) => e.target.value && setAnchor(e.target.value)}
              aria-label="Fecha del periodo"
            />
            <button
              className="wk-icon-button"
              aria-label="Periodo siguiente"
              onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}
            >
              ›
            </button>
          </div>
        )}
        <strong className="period-label">{rangeText(period, range)}</strong>
      </div>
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
      <strong>
        <Odometer value={value} />
      </strong>
      {note && <span>{note}</span>}
    </div>
  );
}

// Paneles de Administración pedidos en el tablero el 15 de diciembre:
// - Estadísticas por satélite en tiempo y precio, con gráficas, para el panel de Martha.
// - Cuadro de cartera de las remisiones como mapa de calor (proveedor por antigüedad del vencimiento).
// - Indicadores de producción: cortes en proceso por estación e imperfectos por satélite y por referencia.
// - Precio base por mayor: Martha lo pone entre Terminación y Bodega a las referencias finales que aún no lo tienen.
import React, { useMemo, useState } from 'react';
import { money } from './model.js';
import { realData, boardStations, cutStations, cutTitle } from './productionModel.js';
import { sum } from './operationsModel.js';
import { satelliteStats, carteraGrid, AGE_BUCKETS, pct } from './adminStatsModel.js';
import { roundPrice, PRICE_STEP } from './retailModel.js';
import './adminStats.css';

const nf = (n) => (n == null ? '—' : n.toLocaleString('es-CO'));

// Barras horizontales en HTML: una fila por satélite, ancho proporcional al mayor valor.
function Bars({ rows, value, format, empty = '—', tone }) {
  const max = Math.max(0, ...rows.map((r) => value(r) || 0));
  return (
    <ol className="st-bars" style={tone ? { '--bar': tone } : undefined}>
      {rows.map((r) => {
        const v = value(r);
        return (
          <li key={r.id}>
            <span className="st-name">{r.name}</span>
            <span className="st-track">
              {v != null && max > 0 && <i style={{ width: `${Math.max(2, (v / max) * 100)}%` }} />}
            </span>
            <span className="st-val">{v == null ? empty : format(v)}</span>
          </li>
        );
      })}
    </ol>
  );
}

const METRICS = [
  ['rate', 'Tarifa promedio por prenda', (v) => money(v), 'var(--area, #201e1f)'],
  ['age', 'Días que lleva afuera lo pendiente', (v) => `${v} días`, '#fc3838'],
  ['avgDays', 'Días promedio de regreso', (v) => `${v} días`, '#3939ff'],
  ['shortPct', 'Faltante según SEGUIMIENTO 2026', (v) => `${v.toLocaleString('es-CO')} %`, '#fc3838'],
  ['imperfectPct', 'Imperfectos en la recepción', (v) => `${v.toLocaleString('es-CO')} %`, '#7d00ff'],
  ['sent', 'Prendas enviadas en 2026', (v) => v.toLocaleString('es-CO'), '#37de52'],
];

export function SatelliteStats({ ops, limit = 12 }) {
  const rows = useMemo(() => satelliteStats(ops.production), [ops.production]);
  const [metric, setMetric] = useState('rate');
  const [key, label, format, tone] = METRICS.find((m) => m[0] === metric);
  const shown = [...rows]
    .filter((r) => r[key] != null)
    .sort((a, b) => b[key] - a[key])
    .slice(0, limit);
  const withRate = rows.filter((r) => r.rate != null),
    withAge = rows.filter((r) => r.age != null);
  const avg = (l, k) => (l.length ? Math.round(l.reduce((n, r) => n + r[k], 0) / l.length) : null);
  return (
    <section className="production-panel sat-stats">
      <div className="wk-section-head">
        <div>
          <h2>Satélites · tiempo y precio</h2>
          <p>
            {rows.length} satélites con trabajo en 2026. Tarifa promedio{' '}
            {avg(withRate, 'rate') ? money(avg(withRate, 'rate')) : '—'} por prenda · lo pendiente lleva en promedio{' '}
            {avg(withAge, 'age') ?? '—'} días afuera.
          </p>
        </div>
      </div>
      <div className="st-tabs" role="tablist" aria-label="Medida">
        {METRICS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={k === metric} onClick={() => setMetric(k)}>
            {l}
          </button>
        ))}
      </div>
      {shown.length ? (
        <Bars rows={shown} value={(r) => r[key]} format={format} tone={tone} />
      ) : (
        <p className="st-empty">
          {key === 'avgDays'
            ? 'Todavía no hay regresos con fecha. Se llena cuando Producción registra en COLOSO el envío y el regreso de cada trabajo.'
            : key === 'imperfectPct'
              ? 'Todavía no hay recepciones talla por talla. Se llena cuando Bodega recibe en COLOSO lo que entrega cada satélite.'
              : 'Sin datos para esta medida.'}
        </p>
      )}
      <p className="wk-caption">
        {label}. Mostrando {shown.length} de {rows.length}, de mayor a menor. Tarifa: la de las referencias finales en
        COLOSO o, si no hay, el promedio de la hoja de tarifas 2026. Días afuera: desde la fecha del corte hasta hoy
        para lo que sigue en el satélite.
      </p>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Satélite</th>
              <th>Enviadas</th>
              <th>Faltan por volver</th>
              <th>Tarifa promedio</th>
              <th>Días afuera</th>
              <th>Faltantes</th>
              <th>Imperfectos</th>
              <th>Confección registrada</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 30).map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.name}</strong>
                  <small>
                    {r.assignments} trabajos · {r.open} abiertos
                  </small>
                </td>
                <td>{nf(r.sent)}</td>
                <td>{nf(r.missing)}</td>
                <td>
                  {r.rate == null ? '—' : money(r.rate)}
                  {r.rateSource && <small>{r.rateSource}</small>}
                </td>
                <td>{r.age == null ? '—' : `${r.age} días`}</td>
                <td>{r.shortPct == null ? '—' : `${r.shortPct.toLocaleString('es-CO')} %`}</td>
                <td>{r.imperfectPct == null ? '—' : `${r.imperfectPct.toLocaleString('es-CO')} %`}</td>
                <td>{r.value ? money(r.value) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function CarteraHeat({ bills = realData.bills }) {
  const rows = useMemo(() => carteraGrid(bills), [bills]);
  const max = Math.max(1, ...rows.flatMap((r) => Object.values(r.cells)));
  const col = Object.fromEntries(AGE_BUCKETS.map(([k]) => [k, rows.reduce((n, r) => n + (r.cells[k] || 0), 0)]));
  const all = rows.reduce((n, r) => n + r.total, 0);
  return (
    <section className="production-panel cartera">
      <div className="wk-section-head">
        <div>
          <h2>Cartera de remisiones · mapa de calor</h2>
          <p>
            <strong>{money(all)}</strong> por pagar a {rows.length} proveedores. Entre más oscuro, más plata y más
            vencida.
          </p>
        </div>
      </div>
      <div className="wk-table-wrap">
        <table className="heat">
          <thead>
            <tr>
              <th>Proveedor</th>
              {AGE_BUCKETS.map(([k, l]) => (
                <th key={k}>{l}</th>
              ))}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.supplier}>
                <th scope="row">
                  {r.supplier}
                  <small>
                    {r.n} {r.n === 1 ? 'remisión' : 'remisiones'}
                  </small>
                </th>
                {AGE_BUCKETS.map(([k], i) => {
                  const v = r.cells[k] || 0,
                    // El peso combina el valor y qué tan vencido está.
                    k2 = v ? Math.min(1, 0.12 + (v / max) * 0.6 + i * 0.07) : 0;
                  return (
                    <td
                      key={k}
                      className={k2 > 0.55 ? 'hot' : ''}
                      style={{ '--k': k2 }}
                      title={v ? `${r.supplier} · ${money(v)}` : undefined}
                    >
                      {v ? money(v) : '—'}
                    </td>
                  );
                })}
                <td className="heat-total">{money(r.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {AGE_BUCKETS.map(([k]) => (
                <td key={k}>{col[k] ? money(col[k]) : '—'}</td>
              ))}
              <td className="heat-total">{money(all)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="wk-caption">
        Días contados desde la fecha de vencimiento de cada remisión en REMISIONES 2026 hasta hoy. Las canceladas no
        aparecen.
      </p>
    </section>
  );
}

// Indicadores de producción para Administración (Ventas no los ve): cortes en proceso por estación e imperfectos.
export function ProductionIndicators({ ops }) {
  const p = ops.production,
    cuts = p.cuts.filter((c) => !c.companion);
  const st = Object.fromEntries(boardStations.map(([k]) => [k, { cuts: 0, units: 0 }]));
  for (const c of cuts)
    for (const k of cutStations(c)) {
      st[k].cuts++;
      st[k].units += sum(c.quantities);
    }
  const inProcess = boardStations.filter(([k]) => k !== 'bodega');
  const open = inProcess.reduce((n, [k]) => n + st[k].cuts, 0);
  const sats = satelliteStats(p).filter((r) => r.imperfectPct != null);
  const byRef = new Map();
  for (const c of cuts)
    for (const a of c.assignments)
      for (const o of a.outputs || [])
        if (o.receipt) {
          const r = byRef.get(o.ref) || { id: o.ref, name: o.ref, checked: 0, bad: 0, cut: cutTitle(c) };
          r.checked += sum(o.quantities);
          r.bad += sum(o.receipt.repair || {}) + sum(o.receipt.promotion || {});
          byRef.set(o.ref, r);
        }
  const refs = [...byRef.values()].map((r) => ({ ...r, pct: pct(r.bad, r.checked) })).sort((a, b) => b.pct - a.pct);
  return (
    <>
      <section className="production-panel">
        <div className="wk-section-head">
          <div>
            <h2>Cortes en proceso</h2>
            <p>
              <strong>{open}</strong> cortes en alguna estación antes de Bodega · {st.bodega.cuts} ya en Bodega.
            </p>
          </div>
        </div>
        <Bars
          rows={inProcess.map(([k, l]) => ({ id: k, name: l, cuts: st[k].cuts }))}
          value={(r) => r.cuts || null}
          format={(v) => `${v} cortes`}
          empty="0"
          tone="#fc3838"
        />
        <p className="wk-caption">
          Un corte repartido entre varios satélites cuenta en cada estación donde tiene prendas.
        </p>
      </section>
      <section className="production-panel">
        <h2>Imperfectos por satélite y por referencia</h2>
        {sats.length ? (
          <div className="st-two">
            <div>
              <h3>Por satélite</h3>
              <Bars
                rows={sats}
                value={(r) => r.imperfectPct}
                format={(v) => `${v.toLocaleString('es-CO')} %`}
                tone="#7d00ff"
              />
            </div>
            <div>
              <h3>Por referencia</h3>
              <Bars
                rows={refs.slice(0, 10)}
                value={(r) => r.pct}
                format={(v) => `${v.toLocaleString('es-CO')} %`}
                tone="#7d00ff"
              />
            </div>
          </div>
        ) : (
          <p className="st-empty">
            Todavía no hay recepciones talla por talla. Se llena cuando Bodega recibe en COLOSO lo que entrega cada
            satélite: corrección y promoción cuentan como imperfectas.
          </p>
        )}
      </section>
    </>
  );
}

// Precio base por mayor (reunión del 12 nov): Martha lo da entre Terminación y Bodega. Aquí salen las referencias
// finales de Terminación que todavía no tienen precio en la lista mayorista base.
export function BasePrices({ ops, send, canEdit }) {
  const r = ops.retail,
    p = ops.production;
  const list = r.lists.find((l) => /mayor/i.test(l)) || r.lists[0];
  const [values, setValues] = useState({});
  const pending = useMemo(() => {
    const seen = new Map();
    for (const c of p.cuts)
      for (const a of c.assignments)
        for (const o of a.outputs || []) {
          if (!o.ref || seen.has(o.ref)) continue;
          const art = r.articles.find((x) => x.ref === o.ref.toUpperCase());
          if (art?.prices?.[list]) continue;
          seen.set(o.ref, {
            ref: o.ref.toUpperCase(),
            name: art?.name || c.name || c.base || o.ref,
            art,
            cut: c,
            stage: a.stage,
          });
        }
    return [...seen.values()];
  }, [p, r, list]);
  const step = PRICE_STEP.toLocaleString('es-CO');
  const save = (x) => {
    const n = roundPrice(Number(values[x.ref]));
    if (!n) return;
    send(
      'RETAIL_ARTICLE',
      {
        article: {
          ref: x.ref,
          code: x.art?.code || x.ref,
          name: x.name,
          cost: x.art?.cost || 0,
          prices: { ...(x.art?.prices || {}), [list]: n },
        },
      },
      `${x.ref}: precio ${list} ${money(n)}. Ya puede pasar a Bodega con precio.`,
    );
  };
  return (
    <section className="production-panel base-prices">
      <div className="wk-section-head">
        <div>
          <h2>Precio base por mayor · entre Terminación y Bodega</h2>
          <p>
            Referencias finales de Terminación sin precio en {list}. Martha lo escribe aquí; se redondea de {step} en{' '}
            {step}.
          </p>
        </div>
        <span className="wk-status">{pending.length} sin precio</span>
      </div>
      {pending.length ? (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Referencia final</th>
                <th>Corte</th>
                <th>Etapa</th>
                <th>Precio {list}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pending.slice(0, 25).map((x) => (
                <tr key={x.ref}>
                  <td>
                    <strong>{x.ref}</strong>
                    <small>{x.name}</small>
                  </td>
                  <td>{cutTitle(x.cut)}</td>
                  <td>{x.stage}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step={PRICE_STEP}
                      inputMode="numeric"
                      disabled={!canEdit}
                      aria-label={`Precio ${list} de ${x.ref}`}
                      value={values[x.ref] ?? ''}
                      onChange={(e) => setValues({ ...values, [x.ref]: e.target.value })}
                    />
                    {Number(values[x.ref]) > 0 && <small>Queda en {money(roundPrice(Number(values[x.ref])))}</small>}
                  </td>
                  <td>
                    <button
                      className="wk-btn primary"
                      disabled={!canEdit || !(Number(values[x.ref]) > 0)}
                      onClick={() => save(x)}
                    >
                      Poner precio
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="st-empty">Todas las referencias que salieron de Terminación ya tienen precio en {list}.</p>
      )}
      {!canEdit && <p className="wk-caption">Solo consulta: el precio lo ponen Martha o Adiela.</p>}
    </section>
  );
}

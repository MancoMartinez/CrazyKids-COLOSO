// Panel de Martha (15 dic): finanzas y producción en una pantalla, con gráficas que se pueden cambiar, un simulador
// «¿Y si…?» y un formulario para registrar las ventas y costos reales del mes. Cada cifra dice si es real,
// registrada o estimada. La simulación no cambia nada en las áreas: solo muestra el efecto.
import React, { useMemo, useState } from 'react';
import { PageHead } from './ui/work.jsx';
import { money } from './model.js';
import PanelChart, { compact } from './ui/PanelChart.jsx';
import {
  defaultAssumptions,
  lastMonths,
  monthlySeries,
  cashFlow,
  productionNow,
  simulate,
  PRESETS,
  monthLabel,
} from './panelModel.js';
import { realData } from './productionModel.js';
import './marthaPanel.css';
import './adminStats.css';

const C = { blue: '#3939ff', red: '#fc3838', green: '#37de52', ink: '#201e1f', pink: '#fc7abe', violet: '#7d00ff' };
const METRICS = [
  ['sales', 'Ventas', C.blue],
  ['margin', 'Margen bruto', C.green],
  ['cost', 'Costos', C.red],
  ['made', 'Prendas cortadas', C.violet],
];
const LEVERS = [
  ['priceUp', 'Subir el precio promedio', -10, 20, 1, '%', 'Sobre el precio de lista mayorista.'],
  ['recovered', 'Vender más de lo producido', 0, 15, 1, 'pts', 'Imperfectos recuperados o menos saldos.'],
  ['fasterDays', 'Satélites más rápidos', 0, 30, 1, 'días', 'Días menos que pasan las prendas afuera.'],
  ['collect', 'Cobrar cartera de mayoristas', 0, 100, 5, '%', 'De lo que deben las órdenes con saldo, en 4 semanas.'],
  ['payOverdue', 'Pagar remisiones vencidas', 0, 100, 5, '%', 'Lo vencido a proveedores que se paga esta semana.'],
];

function Seg({ value, options, onChange, label }) {
  return (
    <div className="mp-seg" role="radiogroup" aria-label={label}>
      {options.map(([k, l]) => (
        <button key={k} role="radio" aria-checked={value === k} onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  );
}

// Cifras grandes en corto (6,6 mil M); la cifra exacta queda en el título al pasar el mouse.
const big = (n) => `${n < 0 ? '−' : ''}$ ${compact(Math.abs(n))}`;
const Big = ({ v }) => <strong title={money(v)}>{big(v)}</strong>;

const Delta = ({ v, f = big }) => (
  <em className={v > 0 ? 'up' : v < 0 ? 'down' : ''}>
    {v > 0 ? '+' : v < 0 ? '−' : ''}
    {f(Math.abs(v))}
  </em>
);

export default function MarthaPanel({ ops, send, user }) {
  const canEdit = !!(user?.caps?.includes('articles') || user?.caps?.includes('payments'));
  const saved = defaultAssumptions(ops.retail);
  const [a, setA] = useState(saved),
    [lever, setLever] = useState(PRESETS.Base),
    [metric, setMetric] = useState('sales'),
    [type, setType] = useState('bar'),
    [range, setRange] = useState(12),
    [compare, setCompare] = useState(true);
  const months = useMemo(() => lastMonths(range), [range]);
  const sim = useMemo(() => simulate(ops, a, lever), [ops, a, lever]);
  const base = useMemo(() => monthlySeries(ops, a, months), [ops, a, months]);
  const simSeries = useMemo(() => monthlySeries(ops, a, months, lever), [ops, a, months, lever]);
  const prod = useMemo(() => productionNow(ops.production), [ops.production]);
  const flow = sim.flow;
  const [mKey, mLabel, mColor] = METRICS.find((m) => m[0] === metric);
  const changed = JSON.stringify(lever) !== JSON.stringify(PRESETS.Base);
  const fmt = metric === 'made' ? (n) => Math.round(n).toLocaleString('es-CO') : compact;
  const year = base.reduce(
    (t, r) => ({
      sales: t.sales + r.sales,
      margin: t.margin + r.margin,
      made: t.made + r.made,
      reg: t.reg + (r.source === 'registrado'),
    }),
    { sales: 0, margin: 0, made: 0, reg: 0 },
  );
  const owed = realData.bills.filter((b) => b.status === 'DEBE').reduce((n, b) => n + b.value, 0);
  const inProcess = prod.stations.filter((s) => s.k !== 'bodega').reduce((n, s) => n + s.units, 0);
  const lowest = Math.min(...flow.rows.map((r) => r.balance));
  return (
    <>
      <PageHead
        title="Panel de Martha"
        description="Finanzas y producción en una pantalla. Mueve los controles para ver qué pasaría: la simulación no cambia nada en las áreas."
      />
      <div className="mp-legend">
        <span>
          <b className="tag real">Real</b> cortes 2026, remisiones, cartera y satélites
        </span>
        <span>
          <b className="tag reg">Registrado</b> ventas y costos que escribes abajo
        </span>
        <span>
          <b className="tag est">Estimado</b> prendas × % vendido × precio promedio
        </span>
      </div>

      <div className="mp-kpis">
        <div className="mp-kpi">
          <small>Ventas · {range} meses</small>
          <Big v={year.sales} />
          <span>
            {year.reg
              ? `${year.reg} ${year.reg === 1 ? 'mes registrado' : 'meses registrados'}, el resto estimado`
              : 'Estimado'}
          </span>
        </div>
        <div className="mp-kpi">
          <small>Margen bruto</small>
          <Big v={year.margin} />
          <span>{year.sales ? Math.round((year.margin / year.sales) * 100) : 0} % de las ventas</span>
        </div>
        <div className="mp-kpi">
          <small>Por cobrar a mayoristas</small>
          <Big v={flow.receivable} />
          <span className="tag real">Real</span>
        </div>
        <div className="mp-kpi warn">
          <small>Por pagar a proveedores</small>
          <Big v={owed} />
          <span className="tag real">Real · REMISIONES 2026</span>
        </div>
        <div className="mp-kpi">
          <small>Prendas en proceso</small>
          <strong>{inProcess.toLocaleString('es-CO')}</strong>
          <span>{prod.outside.toLocaleString('es-CO')} afuera en satélites</span>
        </div>
        <div className={`mp-kpi ${lowest < 0 ? 'warn' : 'ok'}`}>
          <small>Caja más baja · 8 semanas</small>
          <Big v={lowest} />
          <span>Con caja de hoy {big(a.cash)}</span>
        </div>
      </div>

      <section className="production-panel mp-card">
        <div className="mp-head">
          <h2>{mLabel} por mes</h2>
          <div className="mp-tools">
            <Seg label="Medida" value={metric} onChange={setMetric} options={METRICS.map(([k, l]) => [k, l])} />
            <Seg
              label="Tipo"
              value={type}
              onChange={setType}
              options={[
                ['bar', 'Barras'],
                ['line', 'Línea'],
                ['area', 'Área'],
              ]}
            />
            <Seg
              label="Rango"
              value={range}
              onChange={setRange}
              options={[
                [6, '6 meses'],
                [12, '12 meses'],
              ]}
            />
            {metric !== 'made' && (
              <label className="packing-check">
                <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
                Comparar con la simulación
              </label>
            )}
          </div>
        </div>
        <PanelChart
          labels={base.map((r) => r.label)}
          marks={base.map((r) => (r.made || r.source === 'registrado' ? r.source : 'sin cortes'))}
          type={type}
          format={fmt}
          series={[
            {
              key: 'base',
              label: metric === 'made' ? 'Prendas' : 'Hoy',
              color: mColor,
              values: base.map((r) => r[mKey]),
            },
            ...(compare && metric !== 'made' && changed
              ? [
                  {
                    key: 'sim',
                    label: 'Simulado',
                    color: C.ink,
                    dashed: true,
                    solid: true,
                    values: simSeries.map((r) => r[mKey]),
                  },
                ]
              : []),
          ]}
        />
        <p className="wk-caption">
          Barras claras: estimado. Barras llenas: registrado por Martha. Prendas cortadas: CORTES 2026 y los cortes de
          COLOSO. {compare && changed ? 'Línea punteada: con los controles del simulador.' : ''}
        </p>
      </section>

      <div className="mp-two">
        <section className="production-panel mp-card mp-sim">
          <div className="mp-head">
            <h2>¿Y si…?</h2>
            <Seg
              label="Escenario"
              value={Object.keys(PRESETS).find((k) => JSON.stringify(PRESETS[k]) === JSON.stringify(lever)) || ''}
              onChange={(k) => setLever(PRESETS[k])}
              options={Object.keys(PRESETS).map((k) => [k, k])}
            />
          </div>
          {LEVERS.map(([k, l, min, max, step, unit, help]) => (
            <label key={k} className="mp-lever">
              <span>
                <b>{l}</b>
                <output>
                  {lever[k] > 0 && k === 'priceUp' ? '+' : ''}
                  {lever[k]} {unit}
                </output>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={lever[k]}
                onChange={(e) => setLever({ ...lever, [k]: Number(e.target.value) })}
              />
              <small>{help}</small>
            </label>
          ))}
          <div className="mp-out">
            <div>
              <small>Ventas en un año</small>
              <Big v={sim.sim.sales} />
              <Delta v={sim.sim.sales - sim.base.sales} />
            </div>
            <div>
              <small>Margen bruto en un año</small>
              <Big v={sim.sim.margin} />
              <Delta v={sim.sim.margin - sim.base.margin} />
            </div>
            <div>
              <small>Caja en 8 semanas</small>
              <Big v={sim.cashSim} />
              <Delta v={sim.cashSim - sim.cashBase} />
            </div>
            <div>
              <small>Plata que se libera en satélites</small>
              <Big v={sim.freed} />
              <span>Costo de lo que llega antes</span>
            </div>
          </div>
        </section>

        <section className="production-panel mp-card">
          <div className="mp-head">
            <h2>Caja de las próximas 8 semanas</h2>
          </div>
          <PanelChart
            labels={flow.rows.map((r) => r.label)}
            type="bar"
            zero
            height={240}
            series={[
              { key: 'in', label: 'Entra', color: C.green, solid: true, values: flow.rows.map((r) => r.inflow) },
              { key: 'out', label: 'Sale', color: C.red, solid: true, values: flow.rows.map((r) => -r.outflow) },
            ]}
          />
          <PanelChart
            labels={flow.rows.map((r) => r.label)}
            type="area"
            zero
            height={170}
            series={[{ key: 'bal', label: 'Saldo', color: C.ink, values: flow.rows.map((r) => r.balance) }]}
          />
          <p className="wk-caption">
            Sale: remisiones de proveedores por fecha de vencimiento (lo vencido, esta semana) y cuentas de satélites
            preparadas. Entra: la cartera que se cobre y las ventas estimadas del mes repartidas por semana.
          </p>
        </section>
      </div>

      <div className="mp-two">
        <section className="production-panel mp-card">
          <div className="mp-head">
            <h2>Producción hoy</h2>
            <span className="tag real">Real</span>
          </div>
          <ol className="st-bars" style={{ '--bar': C.violet }}>
            {prod.stations.map((st) => (
              <li key={st.k}>
                <span className="st-name">{st.label}</span>
                <span className="st-track">
                  {st.units > 0 && (
                    <i
                      style={{
                        width: `${Math.max(2, (st.units / Math.max(...prod.stations.map((x) => x.units))) * 100)}%`,
                      }}
                    />
                  )}
                </span>
                <span className="st-val">
                  {st.units.toLocaleString('es-CO')} · {st.cuts} {st.cuts === 1 ? 'corte' : 'cortes'}
                </span>
              </li>
            ))}
          </ol>
          <p className="wk-caption">
            Prendas y cortes en cada estación, con los cortes reales de 2026 y los de COLOSO.
          </p>
        </section>
        <Assumptions a={a} setA={setA} saved={saved} send={send} canEdit={canEdit} />
      </div>

      <MonthEntry ops={ops} send={send} canEdit={canEdit} />
    </>
  );
}

function Assumptions({ a, setA, saved, send, canEdit }) {
  const field = (k, label, props, help) => (
    <label className="mp-field">
      {label}
      <input
        type="number"
        value={a[k]}
        disabled={!canEdit}
        onChange={(e) => setA({ ...a, [k]: Number(e.target.value) })}
        {...props}
      />
      <small>{help}</small>
    </label>
  );
  const dirty = ['price', 'sold', 'costPct', 'cash'].some((k) => a[k] !== saved[k]);
  return (
    <section className="production-panel mp-card">
      <div className="mp-head">
        <h2>Supuestos</h2>
        <span className="tag est">Editables</span>
      </div>
      <div className="mp-fields">
        {field('price', 'Precio promedio por prenda', { min: 1000, step: 1000 }, 'Promedio de la lista mayorista')}
        {field('sold', '% de lo producido que se vende', { min: 0, max: 100 }, 'Supuesto: ajústalo con tus datos')}
        {field('costPct', '% de costo sobre el precio', { min: 0, max: 100 }, 'Tela, confección e insumos')}
        {field('cash', 'Caja de hoy · COP', { step: 1000000 }, 'Ejemplo: escribe el saldo real')}
      </div>
      {canEdit ? (
        <div className="production-actions">
          <button
            className="wk-btn primary"
            disabled={!dirty}
            onClick={() =>
              send(
                'RETAIL_PANEL',
                { settings: { price: a.price, sold: a.sold, costPct: a.costPct, cash: a.cash } },
                'Supuestos guardados.',
              )
            }
          >
            Guardar supuestos
          </button>
          <button className="wk-btn" disabled={!dirty} onClick={() => setA(saved)}>
            Deshacer
          </button>
        </div>
      ) : (
        <p className="wk-caption">Solo consulta: los supuestos los ajustan Martha o Yazmín.</p>
      )}
    </section>
  );
}

function MonthEntry({ ops, send, canEdit }) {
  const months = lastMonths(12).reverse(),
    reg = ops.retail.monthly || {};
  const [m, setM] = useState(months[0]),
    [sales, setSales] = useState(''),
    [cost, setCost] = useState(''),
    [note, setNote] = useState('');
  const pick = (k) => {
    setM(k);
    setSales(reg[k] ? String(reg[k].sales) : '');
    setCost(reg[k] ? String(reg[k].cost) : '');
    setNote(reg[k]?.note || '');
  };
  return (
    <section className="production-panel mp-card">
      <div className="mp-head">
        <h2>Registrar datos reales del mes</h2>
        <span className="tag reg">Registrado</span>
      </div>
      <p>
        Escribe lo que vendió y costó Crazy Kids en el mes (de World Office o de contabilidad). Ese mes deja de ser
        estimado en todas las gráficas.
      </p>
      {canEdit && (
        <form
          className="mp-month"
          onSubmit={(e) => {
            e.preventDefault();
            send(
              'RETAIL_MONTH',
              { month: m, sales: Number(sales), cost: Number(cost), note },
              `${monthLabel(m)} registrado.`,
            );
          }}
        >
          <label>
            Mes
            <select value={m} onChange={(e) => pick(e.target.value)}>
              {months.map((k) => (
                <option key={k} value={k}>
                  {monthLabel(k)}
                  {reg[k] ? ' · registrado' : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ventas · COP
            <input
              type="number"
              min="0"
              step="1000"
              required
              value={sales}
              onChange={(e) => setSales(e.target.value)}
            />
          </label>
          <label>
            Costos · COP
            <input type="number" min="0" step="1000" required value={cost} onChange={(e) => setCost(e.target.value)} />
          </label>
          <label>
            Nota
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="De dónde sale" />
          </label>
          <button className="wk-btn primary">Guardar mes</button>
        </form>
      )}
      {Object.keys(reg).length > 0 && (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Mes</th>
                <th>Ventas</th>
                <th>Costos</th>
                <th>Margen</th>
                <th>Quién</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {Object.entries(reg)
                .sort((x, y) => y[0].localeCompare(x[0]))
                .map(([k, r]) => (
                  <tr key={k}>
                    <td>
                      <strong>{monthLabel(k)}</strong>
                      {r.note && <small>{r.note}</small>}
                    </td>
                    <td>{money(r.sales)}</td>
                    <td>{money(r.cost)}</td>
                    <td>{money(r.sales - r.cost)}</td>
                    <td>{r.by}</td>
                    <td>
                      {canEdit && (
                        <button
                          className="wk-btn quiet"
                          onClick={() =>
                            send('RETAIL_MONTH', { month: k, remove: true }, `${monthLabel(k)} vuelve a estimado.`)
                          }
                        >
                          Quitar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Ficha de costo por prenda (nota del tablero, 28 nov): cada parte del costo, la tela por promedio, el porcentaje de
// ganancia editable y el precio de 1.000 en 1.000. Martha la guarda y, si quiere, la aplica a una lista de precios.
// kind="maquila" (tablero, 15 dic): la prenda llega hecha de la maquila externa; sin tela ni confección propia.
import React, { useMemo, useState } from 'react';
import { money } from './model.js';
import { partsOf, costOf, PRICE_STEP } from './retailModel.js';
import Odometer from './ui/Odometer.jsx';

const empty = () => ({ parts: {}, avg: '', fabricPrice: '', margin: 40 });
const step = PRICE_STEP.toLocaleString('es-CO');

export default function CostSheet({ ops, send, canEdit, kind = 'propia' }) {
  const r = ops.retail,
    p = ops.production,
    maquila = kind === 'maquila',
    book = (maquila ? r.maquilaSheets : r.costSheets) || {},
    parts = partsOf(kind);
  const [ref, setRef] = useState(r.articles.find((a) => book[a.ref])?.ref || r.articles[0]?.ref || ''),
    [v, setV] = useState(() => book[ref] || empty()),
    [list, setList] = useState(r.lists.find((l) => /mayor/i.test(l)) || r.lists[0]);
  const article = r.articles.find((a) => a.ref === ref.trim().toUpperCase());
  // Sugerencias de lo que COLOSO ya sabe: tarifa de confección de esa referencia y promedio de tela de René.
  const hint = useMemo(() => {
    const code = ref.trim().toUpperCase();
    const rates = p.cuts.flatMap((c) =>
      c.assignments.flatMap((a) => a.outputs.filter((o) => o.ref === code && o.rate)),
    );
    const avgs = p.cuts.filter((c) => c.code === code && Number(c.avg) > 0).map((c) => Number(c.avg));
    return {
      sewing: rates.at(-1)?.rate || null,
      avg: avgs.length ? Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 100) / 100 : null,
    };
  }, [ref, p]);
  const sheet = {
    kind,
    parts: Object.fromEntries(parts.map(([k]) => [k, Number(v.parts[k]) || 0])),
    avg: maquila ? 0 : Number(v.avg) || 0,
    fabricPrice: maquila ? 0 : Number(v.fabricPrice) || 0,
    margin: Number(v.margin) || 0,
  };
  const { fabric, cost, price } = costOf(sheet),
    raw = Math.round(cost * (1 + sheet.margin / 100));
  const pick = (next) => {
    setRef(next);
    const found = r.articles.find((a) => a.ref === next.trim().toUpperCase());
    setV((found && book[found.ref]) || empty());
  };
  const save = (apply) =>
    send(
      'RETAIL_COST_SHEET',
      { ref: article.ref, sheet, apply },
      apply
        ? `Precio ${money(price)} aplicado a ${apply}.`
        : maquila
          ? 'Costo de maquila guardado.'
          : 'Ficha de costo guardada.',
    );
  return (
    <section className="production-panel cost-sheet">
      <div className="wk-section-head">
        <div>
          <h2>{maquila ? 'Costo de una prenda de maquila' : 'Ficha de costo por prenda'}</h2>
          <p>
            {maquila
              ? `Lo que se le paga a la maquila por prenda más lo que pone Crazy Kids: etiquetas, marquillas, botones, taches, apliques, cordón y otros. Ganancia y precio de ${step} en ${step}.`
              : `Cada parte del costo, la tela por promedio, tu porcentaje de ganancia y el precio de ${step} en ${step}.`}
          </p>
        </div>
        <label>
          Referencia
          <input list="ck-cost-refs" value={ref} onChange={(e) => pick(e.target.value)} />
          <datalist id="ck-cost-refs">
            {r.articles.slice(0, 400).map((a) => (
              <option key={a.ref} value={a.ref}>
                {a.name}
              </option>
            ))}
          </datalist>
        </label>
      </div>
      {!article ? (
        <p className="wk-caption">Elige una referencia de Artículos y precios.</p>
      ) : (
        <div className="cost-grid">
          <div className="cost-inputs">
            <h3>
              {article.ref} · {article.name}
            </h3>
            {!maquila && (
              <fieldset className="cost-fabric">
                <legend>Tela</legend>
                <label>
                  Promedio por prenda · metros
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={!canEdit}
                    value={v.avg}
                    onChange={(e) => setV({ ...v, avg: e.target.value })}
                  />
                  {hint.avg != null && <small>Promedio de René en los cortes: {hint.avg} m</small>}
                </label>
                <label>
                  Valor del metro · COP
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={!canEdit}
                    value={v.fabricPrice}
                    onChange={(e) => setV({ ...v, fabricPrice: e.target.value })}
                  />
                  <small>Lo da Claudia</small>
                </label>
              </fieldset>
            )}
            <div className="cost-parts">
              {parts.map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={!canEdit}
                    value={v.parts[k] ?? ''}
                    onChange={(e) => setV({ ...v, parts: { ...v.parts, [k]: e.target.value } })}
                  />
                  {k === 'confeccion' && hint.sewing != null && (
                    <small>Tarifa del satélite en COLOSO: {money(hint.sewing)}</small>
                  )}
                </label>
              ))}
            </div>
          </div>
          <aside className="cost-result">
            <dl>
              {!maquila && (
                <div>
                  <dt>Tela</dt>
                  <dd>{money(fabric)}</dd>
                </div>
              )}
              <div>
                <dt>Costo de la prenda</dt>
                <dd className="cost-big">
                  $ <Odometer value={cost.toLocaleString('es-CO')} />
                </dd>
              </div>
              <div>
                <dt>
                  Ganancia
                  <input
                    className="cost-margin"
                    type="number"
                    min="0"
                    max="500"
                    step="1"
                    disabled={!canEdit}
                    value={v.margin}
                    onChange={(e) => setV({ ...v, margin: e.target.value })}
                    aria-label="Porcentaje de ganancia"
                  />
                  %
                </dt>
                <dd>{money(raw)}</dd>
              </div>
              <div className="cost-price">
                <dt>
                  Precio de {step} en {step}
                </dt>
                <dd className="cost-big">
                  $ <Odometer value={price.toLocaleString('es-CO')} />
                </dd>
              </div>
            </dl>
            {canEdit ? (
              <div className="cost-actions">
                <button className="wk-btn" disabled={!cost} onClick={() => save()}>
                  Guardar ficha
                </button>
                <label>
                  Lista
                  <select value={list} onChange={(e) => setList(e.target.value)}>
                    {r.lists.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <button className="wk-btn primary" disabled={!price} onClick={() => save(list)}>
                  Usar como precio de {list}
                </button>
                <p className="wk-caption">
                  Hoy en {list}: {article.prices[list] ? money(article.prices[list]) : 'sin precio'}. Aplicar también
                  actualiza el costo promedio del artículo.
                </p>
              </div>
            ) : (
              <p className="wk-caption">Solo consulta: la ficha la ajustan Martha o Adiela.</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

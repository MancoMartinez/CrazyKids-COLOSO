// Insumos y aplique por corte, por grupo y número (reunión del 12 nov): Martha los asigna desde Administración y
// Terminación los marca como entregados. Al marcarse salen del inventario de insumos.
import React, { useState } from 'react';
import { PageHead } from './ui/work.jsx';
import { realData, supplyAvailable, cutTitle, isExample } from './productionModel.js';
import { sum } from './operationsModel.js';

const groups = realData.supplies.map((c) => c.name);
const planOf = (c) => (Array.isArray(c.supplyPlan) ? c.supplyPlan : []);

export function SupplyPlanEditor({ ops, send, cut: c, canEdit }) {
  const p = ops.production,
    [group, setGroup] = useState(groups.find((g) => g.startsWith('BOTON')) || groups[0]),
    [ref, setRef] = useState(''),
    [size, setSize] = useState(''),
    [qty, setQty] = useState(''),
    [note, setNote] = useState('');
  const cat = realData.supplies.find((x) => x.name === group) || realData.supplies[0],
    item = cat.items.find((i) => i.r === ref.trim()),
    left = item ? supplyAvailable(p, cat.name, item, cat.bySize ? size : undefined) : null,
    plan = planOf(c),
    units = sum(c.quantities || {});
  const ok = item && (!cat.bySize || size) && Number(qty) > 0;
  return (
    <section className="production-panel supply-plan">
      <div className="wk-section-head">
        <div>
          <h2>Insumos y aplique del corte</h2>
          <p>
            {cutTitle(c)} · {units} prendas. Elige el grupo y el número del insumo. Terminación los verá como lista de
            chequeo y, al marcarlos, salen del inventario.
          </p>
        </div>
      </div>
      {plan.length ? (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Grupo</th>
                <th>Número</th>
                <th>Cantidad</th>
                <th>Estado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {plan.map((x) => (
                <tr key={x.id}>
                  <td>{x.kind}</td>
                  <td>{x.category}</td>
                  <td>
                    <strong>{x.ref}</strong>
                    {x.size && <small>Talla {x.size}</small>}
                    {x.note && <small>{x.note}</small>}
                  </td>
                  <td>{x.qty}</td>
                  <td>{x.checked ? `Entregado · ${x.checked.owner}` : 'Por entregar en terminación'}</td>
                  <td>
                    {canEdit && !x.checked && (
                      <button
                        className="wk-text-button"
                        onClick={() =>
                          send('PROD_SUPPLY_PLAN', { cutId: c.id, remove: x.id }, 'Insumo quitado del corte.')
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
      ) : (
        <p className="wk-caption">Este corte aún no tiene insumos ni aplique asignados.</p>
      )}
      {canEdit ? (
        <div className="supply-pick">
          <label>
            Grupo
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value);
                setRef('');
                setSize('');
              }}
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label>
            Número
            <input list="ck-supply-refs" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Ej.: 1" />
            <datalist id="ck-supply-refs">
              {cat.items.map((i) => (
                <option key={i.r} value={i.r}>
                  {i.note || ''}
                </option>
              ))}
            </datalist>
          </label>
          {cat.bySize && (
            <label>
              Talla
              <select value={size} onChange={(e) => setSize(e.target.value)} disabled={!item}>
                <option value="">Elige</option>
                {item &&
                  Object.keys(item.sizes).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label>
            Cantidad
            <input type="number" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <label>
            Nota
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opcional" />
          </label>
          <button
            className="wk-btn primary"
            disabled={!ok}
            onClick={() => {
              if (
                send(
                  'PROD_SUPPLY_PLAN',
                  {
                    cutId: c.id,
                    category: group,
                    ref: ref.trim(),
                    size: cat.bySize ? size : undefined,
                    qty: Number(qty),
                    note,
                  },
                  'Insumo asignado al corte.',
                )
              ) {
                setRef('');
                setQty('');
                setNote('');
              }
            }}
          >
            Asignar al corte
          </button>
          <p className="wk-caption">
            {ref.trim() && !item
              ? `El número ${ref.trim()} no existe en ${group}.`
              : item
                ? `Disponible en inventario: ${left ?? 'sin cantidad en el Excel'}.`
                : `${cat.items.length} números en ${group}.`}
          </p>
        </div>
      ) : (
        <p className="wk-caption">Solo consulta: los insumos del corte los asigna Martha.</p>
      )}
    </section>
  );
}

// Lista de chequeo de Terminación: lo que Martha asignó al corte. Marcarlo registra la salida del inventario.
export function SupplyChecklist({ cut: c, send }) {
  const plan = planOf(c),
    [owner, setOwner] = useState('');
  if (!plan.length) return null;
  const done = plan.filter((x) => x.checked).length;
  return (
    <section className="production-panel supply-check">
      <div className="wk-section-head">
        <div>
          <h2>Insumos y aplique para terminación</h2>
          <p>
            Asignados por Martha · {done} de {plan.length} entregados. Al marcarlos salen del inventario de insumos.
          </p>
        </div>
        <label>
          Quién recibe
          <input maxLength={200} value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Nombre" />
        </label>
      </div>
      <ul className="check-list">
        {plan.map((x) => (
          <li key={x.id} className={x.checked ? 'done' : ''}>
            <span className="check-box" aria-hidden="true" />
            <span>
              <strong>
                {x.kind} · {x.category} {x.ref}
                {x.size ? ` · talla ${x.size}` : ''}
              </strong>
              <small>
                {x.qty} unidades{x.note ? ` · ${x.note}` : ''}
                {x.checked ? ` · entregado a ${x.checked.owner}` : ''}
              </small>
            </span>
            {!x.checked && (
              <button
                className="wk-btn"
                disabled={!owner.trim()}
                onClick={() =>
                  send(
                    'PROD_SUPPLY_CHECK',
                    { cutId: c.id, planId: x.id, owner: owner.trim() },
                    `${x.kind} entregado. Salió del inventario de insumos.`,
                  )
                }
              >
                Marcar entregado
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

// Administración: cortes abiertos para asignar insumos y aplique.
export function SupplyCuts({ ops, go }) {
  const [term, setTerm] = useState(''),
    t = term.trim().toLowerCase();
  const cuts = ops.production.cuts
    .filter((c) => !c.companion && c.assignments.every((a) => a.stage !== 'En bodega'))
    .filter(
      (c) => !t || `${c.id} ${c.number || ''} ${c.code || ''} ${c.name || c.base || ''}`.toLowerCase().includes(t),
    )
    .sort((a, b) => planOf(b).length - planOf(a).length || Number(isExample(b)) - Number(isExample(a)))
    .slice(0, 60);
  return (
    <>
      <PageHead
        title="Insumos por corte"
        description="Martha asigna insumos y aplique a cada corte por grupo y número. Terminación los recibe como lista de chequeo."
      />
      <div className="wk-toolbar">
        <label>
          Buscar corte
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Número, código o prenda" />
        </label>
      </div>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Corte</th>
              <th>Prendas</th>
              <th>Insumos asignados</th>
              <th>Entregados</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cuts.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{cutTitle(c)}</strong>
                  <small>
                    {c.code ? `${c.code} · ` : ''}
                    {c.name || c.base}
                  </small>
                </td>
                <td>{sum(c.quantities || {})}</td>
                <td>{planOf(c).length || '—'}</td>
                <td>{planOf(c).filter((x) => x.checked).length || '—'}</td>
                <td>
                  <button className="wk-btn" onClick={() => go(`cut/${c.id}`)}>
                    Asignar insumos
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

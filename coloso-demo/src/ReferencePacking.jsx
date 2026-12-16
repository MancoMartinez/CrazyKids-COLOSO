import { lineKey } from './colorInventory.js';
import React, { useState, useRef, useEffect } from 'react';
import { ArrowRight, Check, Plus, Minus, Package, MapPin } from 'lucide-react';
import { PageHead, Empty } from './ui/work.jsx';
import {
  catalog,
  sizes,
  sum,
  referenceDistribution,
  queueOrder,
  branchName,
  orderUnits,
  packedUnits,
} from './operationsModel.js';
import { OrderBadges } from './OrderExtras.jsx';
export default function ReferencePacking({ ops, send, go, initialRef = 'S6207' }) {
  const refs = catalog.filter((p) => referenceDistribution(ops, p.ref).rows.length);
  const [chosen, setChosen] = useState(initialRef),
    [selection, setSelection] = useState(null);
  const editor = useRef(null);
  useEffect(() => {
    if (selection) editor.current?.scrollIntoView({ block: 'nearest' });
  }, [selection]);
  const ref = refs.some((p) => p.ref === chosen) ? chosen : refs[0]?.ref;
  if (!ref)
    return (
      <>
        <PageHead title="Por empacar" />
        <Empty title="No quedan referencias por repartir">
          Los pedidos autorizados aparecerán aquí agrupados por referencia.
        </Empty>
      </>
    );
  const product = catalog.find((p) => p.ref === ref),
    distribution = referenceDistribution(ops, ref);
  const selected =
      selection && distribution.rows.find((r) => r.order.id === selection.id && lineKey(r.line) === selection.lineId),
    size = selection?.size;
  const invoice = (o) => o.invoice || o.id.replace('DEMO-', '');
  function nextPending() {
    for (const r of distribution.rows)
      for (const s of sizes)
        if (r.line.packed[s] < r.line.quantities[s]) {
          setSelection({ id: r.order.id, lineId: lineKey(r.line), size: s });
          return;
        }
  }
  return (
    <>
      <PageHead
        title="Repartir prendas por referencia"
        description="Elige una referencia. Cada fila es una orden, un cliente y un color; cada columna, una talla. Empaca esa misma prenda para los distintos locales."
      />
      <PriorityOrders ops={ops} go={go} />
      <ol className="warehouse-guide" aria-label="Cómo empacar">
        <li>
          <b>1</b>
          <span>
            <strong>Ubica la referencia</strong>
            <small>Revisa la prenda y su ubicación.</small>
          </span>
        </li>
        <li>
          <b>2</b>
          <span>
            <strong>Separa por cliente</strong>
            <small>Elige orden y talla en la tabla.</small>
          </span>
        </li>
        <li>
          <b>3</b>
          <span>
            <strong>Cuenta y registra</strong>
            <small>Marca solo lo que pusiste en la lona.</small>
          </span>
        </li>
        <li>
          <b>4</b>
          <span>
            <strong>Revisa y despacha</strong>
            <small>Abre el pedido completo del cliente.</small>
          </span>
        </li>
      </ol>
      <nav className="reference-tabs" aria-label="Referencias a repartir">
        {refs.map((p) => {
          const d = referenceDistribution(ops, p.ref);
          return (
            <button
              key={p.ref}
              aria-pressed={p.ref === ref}
              onClick={() => {
                setChosen(p.ref);
                setSelection(null);
              }}
            >
              <strong>{p.ref}</strong>
              <span>{p.name}</span>
              <small>
                {new Set(d.rows.map((r) => r.order.id)).size} órdenes · {d.pending} por empacar
              </small>
            </button>
          );
        })}
      </nav>
      <div className="reference-head">
        <div>
          <h2>
            {ref} · {product.name}
          </h2>
          <p>
            <MapPin size={15} />
            {ops.locations?.[ref] || product.location}
          </p>
        </div>
        <div>
          <strong>
            {distribution.done} / {distribution.total}
          </strong>
          <span>empacadas de esta referencia</span>
        </div>
        <button className="wk-btn primary" disabled={!distribution.pending} onClick={nextPending}>
          Ir a la primera talla pendiente <ArrowRight size={16} />
        </button>
      </div>
      <div className="warehouse-reference-progress">
        <progress aria-label="Avance de la referencia" value={distribution.done} max={distribution.total} />
        <strong>
          {distribution.pending
            ? `${distribution.pending} prendas pendientes`
            : 'Referencia empacada para todos los clientes'}
        </strong>
        <span>
          {distribution.rows.filter((r) => sum(r.line.packed) === sum(r.line.quantities)).length} de{' '}
          {distribution.rows.length} líneas de color completas en esta referencia
        </span>
      </div>
      <div className="warehouse-legend">
        <span>
          <i className="pending" />
          Pendiente
        </span>
        <span>
          <i className="partial" />
          En proceso
        </span>
        <span>
          <Check size={15} />
          Completa
        </span>
        <span>— No solicitado</span>
      </div>
      <p className="reference-help">
        Pulsa una cantidad para registrar el empaque de <strong>esa talla para ese cliente</strong>. Un visto indica que
        esa casilla está completa.
      </p>
      <div className="wk-table-wrap allocation-matrix">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Orden / cliente</th>
              {sizes.map((s) => (
                <th key={s}>Talla {s}</th>
              ))}
              <th>Total de esta ref.</th>
            </tr>
          </thead>
          <tbody>
            {distribution.rows.map(({ order: o, line: l }) => (
              <tr key={`${o.id}-${lineKey(l)}`}>
                <th>
                  <strong>Orden {invoice(o)}</strong>
                  <span>
                    {o.client}
                    {l.branch ? ` · ${branchName(o, l.branch)}` : ''}
                  </span>
                  {o.urgent && <b className="badge-urgent">Inmediato</b>}
                  <small>
                    <strong>Color: {l.color || 'Por confirmar'}</strong>
                  </small>
                  <small>{o.city}</small>
                  <button className="wk-text-button" onClick={() => go(`tasks/${o.id}`)}>
                    Ver pedido completo
                  </button>
                </th>
                {sizes.map((s) => {
                  const qty = l.quantities[s],
                    packed = l.packed[s],
                    complete = qty > 0 && qty === packed;
                  return (
                    <td key={s} className={complete ? 'wk-packed-cell' : packed ? 'wk-partial-cell' : ''}>
                      {qty ? (
                        <button
                          className="allocation-cell"
                          aria-pressed={
                            selection?.id === o.id && selection?.lineId === lineKey(l) && selection?.size === s
                          }
                          aria-label={`Orden ${invoice(o)}, talla ${s}: ${packed} empacadas de ${qty}, color ${l.color}`}
                          onClick={() =>
                            setSelection({
                              id: o.id,
                              lineId: lineKey(l),
                              size: s,
                            })
                          }
                        >
                          <strong>{qty}</strong>
                          <small>
                            {complete ? <Check size={14} /> : null}
                            {complete ? 'Completa' : packed ? `${packed} de ${qty} emp.` : 'Por empacar'}
                          </small>
                        </button>
                      ) : (
                        <span className="allocation-zero">—</span>
                      )}
                    </td>
                  );
                })}
                <td>
                  <strong>
                    {sum(l.packed)} / {sum(l.quantities)}
                  </strong>
                  <small>
                    {sum(l.packed) === sum(l.quantities)
                      ? 'Referencia completa'
                      : `${sum(l.quantities) - sum(l.packed)} pendientes`}
                  </small>
                  {o.issue && <small className="wk-error">Novedad por resolver</small>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {[
              ['Solicitadas', distribution.requested],
              ['Empacadas', distribution.packed],
              ['Faltan por empacar', distribution.remaining],
            ].map(([label, values]) => (
              <tr key={label}>
                <th>{label}</th>
                {sizes.map((s) => (
                  <td key={s}>{values[s]}</td>
                ))}
                <td>{sum(values)}</td>
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
      {selected ? (
        <section ref={editor} className="allocation-editor" aria-label="Empaque para el cliente seleccionado">
          <div className="allocation-destination">
            <span>Destino de estas prendas</span>
            <h2>{selected.order.client}</h2>
            <p>
              Orden {invoice(selected.order)} · {selected.order.city}
            </p>
            <p>{selected.order.destination}</p>
            <p>
              <strong>Color: {selected.line.color || 'Por confirmar'}</strong>
            </p>
            <div className="allocation-label">
              <Package size={20} />
              <strong>
                {ref} · Talla {size}
              </strong>
              <span>Etiqueta: orden {invoice(selected.order)}</span>
            </div>
          </div>
          <div className="allocation-counter">
            <div className="warehouse-count-state" role="status">
              <Check size={18} />
              <span>
                <strong>
                  {selected.line.packed[size]} de {selected.line.quantities[size]} empacadas
                </strong>
                <small>
                  {selected.line.packed[size] === selected.line.quantities[size]
                    ? 'Casilla completa. Continúa con la siguiente.'
                    : 'Cuenta físicamente antes de registrar.'}
                </small>
              </span>
            </div>
            <h3>
              {selected.line.quantities[size]}{' '}
              {selected.line.quantities[size] === 1 ? 'prenda solicitada' : 'prendas solicitadas'}
            </h3>
            <p>{selected.line.quantities[size] - selected.line.packed[size]} pendientes para este cliente</p>
            <div className="packing-stepper">
              <button
                aria-label="Quitar una del empaque seleccionado"
                disabled={!selected.line.packed[size]}
                onClick={() =>
                  send('PACK', {
                    id: selected.order.id,
                    ref,
                    lineId: lineKey(selected.line),
                    size,
                    quantity: selected.line.packed[size] - 1,
                  })
                }
              >
                <Minus size={20} />
              </button>
              <input
                type="number"
                inputMode="numeric"
                aria-label="Cantidad empacada para este cliente y talla"
                min="0"
                max={selected.line.quantities[size]}
                value={selected.line.packed[size]}
                onChange={(e) =>
                  send('PACK', {
                    id: selected.order.id,
                    ref,
                    lineId: lineKey(selected.line),
                    size,
                    quantity: Number(e.target.value),
                  })
                }
              />
              <button
                aria-label="Sumar una al empaque seleccionado"
                disabled={selected.line.packed[size] === selected.line.quantities[size]}
                onClick={() =>
                  send('PACK', {
                    id: selected.order.id,
                    ref,
                    lineId: lineKey(selected.line),
                    size,
                    quantity: selected.line.packed[size] + 1,
                  })
                }
              >
                <Plus size={20} />
              </button>
            </div>
            <button
              className="wk-btn primary"
              disabled={selected.line.packed[size] === selected.line.quantities[size]}
              onClick={() =>
                send(
                  'PACK',
                  {
                    id: selected.order.id,
                    ref,
                    lineId: lineKey(selected.line),
                    size,
                    quantity: selected.line.quantities[size],
                  },
                  'Empaque registrado solo para esta orden, referencia y talla.',
                )
              }
            >
              Completar esta talla para este cliente
            </button>
            <button className="wk-btn" disabled={!distribution.pending} onClick={nextPending}>
              Siguiente casilla pendiente
            </button>
          </div>
        </section>
      ) : (
        <div className="wk-practice">
          <div>
            <strong>La hoja 7044, ahora conectada con las órdenes de Adiela</strong>
            <p>
              Las cantidades de cada orden permanecen separadas. Los totales de abajo suman los clientes de esta
              referencia. Pulsa una casilla para comenzar.
            </p>
          </div>
        </div>
      )}
      <p className="wk-caption">
        Los despachos se confirman en el pedido completo, después de terminar todas sus referencias. Datos de volumen
        ilustrativos; no son una transcripción exacta de la foto.
      </p>
    </>
  );
}

// Pedidos abiertos en el orden en que Bodega debe atenderlos: despacho inmediato y luego la entrega más cercana.
function PriorityOrders({ ops, go }) {
  const open = ops.orders
    .filter((o) => ['En empaque', 'Incompleto'].includes(o.status))
    .sort(queueOrder)
    .slice(0, 6);
  if (!open.length) return null;
  return (
    <section className="priority-orders">
      <h2>Pedidos por prioridad</h2>
      <div>
        {open.map((o) => (
          <div className="order-hanger" key={o.id}>
            <svg className="order-hook" viewBox="0 0 24 32" aria-hidden="true">
              <path d="M12 31 V20 C12 16 18 15 18 9.5 C18 5.5 15.3 3 12 3 C8.7 3 7 5 7 7.5" />
            </svg>
            <button onClick={() => go(`tasks/${o.id}`)}>
              <small>
                Pedido {o.id}
                {o.pickedBy ? ` · ${o.pickedBy}` : ''}
              </small>
              <strong>{o.client}</strong>
              <OrderBadges order={o} />
              <span>
                {packedUnits(o)} / {orderUnits(o)} prendas
              </span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

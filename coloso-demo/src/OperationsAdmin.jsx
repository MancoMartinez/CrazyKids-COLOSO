import { lineKey } from './colorInventory.js';
import React, { useState } from 'react';
import { Search, Send, ArrowRight, Undo2, MapPin, AlertCircle } from 'lucide-react';
import { OrderNext, PageHead, Back, Status, Empty, History } from './ui/work.jsx';
import {
  catalog,
  sizes,
  sum,
  available,
  reserved,
  shortages,
  canAuthorize,
  orderUnits,
  orderTotal,
  packedUnits,
} from './operationsModel.js';
import { money } from './model.js';
export default function AdminWorkspace({ ops, send, go, section, id }) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('Todos'),
    [reason, setReason] = useState(''),
    [showReturn, setShowReturn] = useState(false);
  const order = ops.orders.find((o) => o.id === id);

  if (section === 'inventory')
    return (
      <>
        <PageHead
          title="Inventario por talla"
          description="Un solo saldo para la venta, la reserva y el empaque. Las unidades empacadas ya no están en estantería."
        />
        <div className="wk-inventory-legend">
          <span>Disponible = estantería − reservado sin empacar</span>
          <span>Descuento al empacar · sin doble salida al despachar</span>
        </div>
        {catalog.map((p) => (
          <section className="wk-stock-section" key={p.ref}>
            <div className="wk-section-head">
              <h2>
                {p.ref} <span>{p.name}</span>
              </h2>
              <span>{ops.locations?.[p.ref] || p.location}</span>
            </div>
            <div className="wk-table-wrap">
              <table className="wk-table">
                <thead>
                  <tr>
                    <th>Movimiento / pedido</th>
                    {sizes.map((s) => (
                      <th key={s}>T. {s}</th>
                    ))}
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['En estantería', (s) => ops.stock[p.ref]?.[s] || 0],
                    ['Reservado', (s) => reserved(ops, p.ref, s)],
                    ['Disponible', (s) => available(ops, p.ref, s)],
                  ].map(([label, fn]) => (
                    <tr className={label === 'Disponible' ? 'wk-total-row' : ''} key={label}>
                      <th>{label}</th>
                      {sizes.map((s) => (
                        <td key={s}>{fn(s)}</td>
                      ))}
                      <td>{sum(Object.fromEntries(sizes.map((s) => [s, fn(s)])))}</td>
                    </tr>
                  ))}
                  {ops.orders
                    .filter((o) => o.lines.some((l) => l.ref === p.ref))
                    .map((o) => {
                      const l = o.lines.find((l) => l.ref === p.ref);
                      return (
                        <tr key={o.id}>
                          <td>
                            <span>
                              {o.id} · {o.status}
                            </span>
                          </td>
                          {sizes.map((s) => (
                            <td className={l.packed[s] > 0 ? 'wk-packed-cell' : ''} key={s}>
                              {l.quantities[s]}
                              {l.packed[s] > 0 && <small>{l.packed[s]} emp.</small>}
                            </td>
                          ))}
                          <td>{sum(l.quantities)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        ))}
        <p className="wk-caption">
          Saldos y ubicaciones iniciales de muestra. El resaltado corresponde a lo empacado, según la hoja 7044.
        </p>
      </>
    );
  if (id && !order)
    return <Empty title="Pedido no encontrado">Vuelve a la lista para elegir un pedido recibido.</Empty>;
  if (order) {
    const missing = shortages(ops, order);
    return (
      <>
        <Back onClick={() => go('orders')} />
        <PageHead title={`Revisar pedido ${order.id}`} description={`${order.client} · ${order.seller}`}>
          <Status value={order.status} />
        </PageHead>
        <OrderNext order={order} />
        <div className="admin-detail">
          <section>
            <div className="wk-recipient">
              <MapPin size={22} />
              <div>
                <h2>{order.client}</h2>
                <p>
                  {order.city} · {order.address || 'Dirección pendiente'}
                </p>
                <small>{order.notes || 'Sin observaciones del cliente'}</small>
              </div>
            </div>
            <AllocationTable orders={[order]} />
            <div className="wk-order-total">
              <span>
                {orderUnits(order)} prendas · {order.lines.length} referencias
              </span>
              <strong>{money(orderTotal(order))}</strong>
            </div>
            {order.issue && (
              <div className="wk-error">
                <AlertCircle size={20} />
                <strong>Novedad de Bodega:</strong> {order.issue}
              </div>
            )}
            <History ops={ops} id={order.id} />
          </section>
          <aside className="admin-release">
            <h2>{order.status === 'En revisión' ? 'Preparar entrega a Bodega' : 'Orden de empaque'}</h2>
            <p>Confirma para quién y dónde se entrega. Bodega define la ubicación de las prendas y cómo empacarlas.</p>
            <label>
              Destino de entrega
              <textarea
                rows="3"
                maxLength={1000}
                value={order.destination || ''}
                disabled={!['En revisión', 'En empaque', 'Incompleto'].includes(order.status)}
                onChange={(e) => send('ASSIGN', { id: order.id, field: 'destination', value: e.target.value })}
              />
            </label>
            {order.status === 'En revisión' ? (
              <>
                {missing.length ? (
                  <div className="wk-error">
                    <strong>Falta disponibilidad</strong>
                    {missing.map((m) => (
                      <p key={m}>{m}</p>
                    ))}
                    <small>Devuelve el pedido para ajustar cantidades o espera la recepción de prendas.</small>
                  </div>
                ) : (
                  <div className="wk-check-note">Hay disponibilidad para todas las tallas.</div>
                )}
                <button
                  className="wk-btn primary"
                  disabled={!canAuthorize(ops, order)}
                  onClick={() => send('AUTHORIZE', { id: order.id }, 'Orden enviada a la cola de Bodega.')}
                >
                  <Send size={18} />
                  Enviar a Bodega
                </button>
                {!order.destination?.trim() && <small>Completa el destino para habilitar el envío.</small>}
                <button className="wk-btn quiet" onClick={() => setShowReturn(!showReturn)}>
                  <Undo2 size={17} />
                  Solicitar corrección
                </button>
                {showReturn && (
                  <div className="wk-return">
                    <label>
                      Motivo de la devolución
                      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows="3" />
                    </label>
                    <button
                      className="wk-btn"
                      disabled={!reason.trim()}
                      onClick={() => {
                        if (send('RETURN', { id: order.id, reason }, 'Pedido devuelto para corrección.'))
                          setShowReturn(false);
                      }}
                    >
                      Devolver a Adiela
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <strong>
                  {packedUnits(order)} de {orderUnits(order)} prendas empacadas
                </strong>
                <progress max={orderUnits(order)} value={packedUnits(order)} />
                <p>
                  {order.status === 'Devuelto'
                    ? order.returnReason
                    : order.status === 'Despachado'
                      ? `${order.packages || '—'} lonas despachadas.`
                      : 'Bodega ya tiene la lista de prendas y el destino.'}
                </p>
                {order.instructions && (
                  <p>
                    <strong>Empaque definido por Bodega:</strong> {order.instructions}
                  </p>
                )}
              </>
            )}
          </aside>
        </div>
      </>
    );
  }
  const filtered = ops.orders.filter(
    (o) =>
      (filter === 'Todos' || o.status === filter) &&
      `${o.id} ${o.client} ${o.lines.map((l) => l.ref).join(' ')}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        title="Revisión de órdenes"
        description="Revisa las órdenes registradas. Solo los pedidos autorizados aparecen en la cola de Bodega."
      />
      <div className="wk-practice">
        <div>
          <strong>Empieza con DEMO-624</strong>
          <p>
            Ya tiene cliente, destino y tallas. Ábrelo, revisa la disponibilidad y pulsa Enviar a Bodega. Los pedidos en
            empaque y despachados muestran las etapas siguientes.
          </p>
        </div>
        <button className="wk-btn" onClick={() => go('orders/DEMO-624')}>
          Abrir pedido de ejemplo
        </button>
      </div>
      <div className="wk-toolbar">
        <label className="wk-search">
          <Search size={18} />
          <input
            aria-label="Buscar pedidos recibidos"
            placeholder="Cliente, pedido o referencia"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Estado del pedido" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {['Todos', 'En revisión', 'En empaque', 'Incompleto', 'Despachado', 'Devuelto'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <AllocationTable orders={filtered} onOpen={(o) => go(`orders/${o.id}`)} />
      {!filtered.length && (
        <Empty title="No hay pedidos en esta vista">Ajusta el filtro o espera un pedido de Ventas.</Empty>
      )}
      <p className="wk-caption">
        Cada fila conserva cliente, referencia, color y cantidades por talla. Los códigos 872, 401 y 0624 son ejemplos
        tomados de los documentos.
      </p>
    </>
  );
}
function AllocationTable({ orders, onOpen }) {
  return (
    <div className="wk-table-wrap">
      <table className="wk-table wk-allocation">
        <thead>
          <tr>
            {[
              'Orden / cliente',
              'Referencia',
              ...sizes.map((s) => `T. ${s}`),
              'Total',
              'Estado',
              ...(onOpen ? [''] : []),
            ].map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.flatMap((o) =>
            o.lines.map((l, i) => (
              <tr key={`${o.id}-${lineKey(l)}`}>
                <td>
                  <strong>{o.id}</strong>
                  <small>{o.client}</small>
                </td>
                <td>
                  <strong>{l.ref}</strong>
                  <small>
                    {l.name} · Color: {l.color || 'Por confirmar'}
                  </small>
                </td>
                {sizes.map((s) => (
                  <td key={s}>{l.quantities[s] || '—'}</td>
                ))}
                <td>{sum(l.quantities)}</td>
                <td>
                  <Status value={o.status} />
                </td>
                {onOpen && (
                  <td>
                    <button
                      className="wk-btn quiet"
                      aria-label={`Revisar pedido ${o.id} referencia ${l.ref} color ${l.color}`}
                      onClick={() => onOpen(o)}
                    >
                      Revisar <ArrowRight size={16} />
                    </button>
                  </td>
                )}
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

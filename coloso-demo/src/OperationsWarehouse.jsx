import { lineKey } from './colorInventory.js';
import { ProductionReceipts } from './WarehouseReceipts.jsx';
import ReferencePacking from './ReferencePacking.jsx';
import DispatchSeal, { dispatchState } from './ui/DispatchSeal.jsx';
import React, { useEffect, useState } from 'react';
import {
  Package,
  Check,
  Plus,
  Minus,
  MapPin,
  ArrowRight,
  Search,
  AlertTriangle,
  Shirt,
  CheckCircle2,
  Box,
} from 'lucide-react';
import { OrderNext, PageHead, Back, Status, Empty } from './ui/work.jsx';
import {
  sizes,
  sum,
  orderUnits,
  packedUnits,
  queueOrder,
  branchesOf,
  branchName,
  warehousePeople,
} from './operationsModel.js';
import { OrderBadges, ProcessNotes, branchUnits, branchPacked } from './OrderExtras.jsx';
export default function WarehouseWorkspace({ ops, send, go, section, id }) {
  const [query, setQuery] = useState(''),
    [lineIndex, setLineIndex] = useState(0),
    [packages, setPackages] = useState(1),
    [checked, setChecked] = useState(false),
    [issue, setIssue] = useState(''),
    [reporting, setReporting] = useState(false);
  const visible = ops.orders.filter((o) => ['En empaque', 'Incompleto', 'Despachado'].includes(o.status)),
    order = visible.find((o) => o.id === id);
  useEffect(() => {
    setLineIndex(0);
    setChecked(false);
    setPackages(1);
    setReporting(false);
    setIssue('');
  }, [id]);
  if (section === 'sheet' || (section === 'tasks' && !id))
    return (
      <ReferencePacking
        key={section === 'sheet' ? id : 'all'}
        ops={ops}
        send={send}
        go={go}
        initialRef={section === 'sheet' ? id : undefined}
      />
    );
  if (['receipts', 'imperfects'].includes(section))
    return <ProductionReceipts ops={ops} send={send} section={section} />;
  if (id && !order)
    return <Empty title="Esta tarea no está disponible">Solo aparecen pedidos enviados a Bodega por Ventas.</Empty>;
  if (order?.status === 'Despachado')
    return (
      <>
        <Back onClick={() => go('completed')}>Volver a despachados</Back>
        <PageHead
          title={`Despacho para ${order.client}`}
          description={`Orden de pedido ${order.invoice || order.id.replace('DEMO-', '')} · ${order.city}`}
        >
          <Status value="Despachado" />
        </PageHead>
        <DispatchSeal order={order} />
        <OrderBadges order={order} />
        <OrderNext order={order} />
        <section className="dispatch-destination">
          <MapPin size={28} />
          <div>
            <h2>Destino del envío</h2>
            <strong>{order.client}</strong>
            <p>{order.destination || order.address || 'Dirección no registrada'}</p>
            <strong>{order.city}</strong>
          </div>
          <div className="dispatch-package-total">
            <Package size={24} />
            <strong>
              {order.packages || '—'} {order.packages === 1 ? 'lona' : 'lonas'}
            </strong>
            <span>
              {orderUnits(order)} prendas · {order.lines.length}{' '}
              {order.lines.length === 1 ? 'referencia' : 'referencias'}
            </span>
            {order.pickedBy && <span>Sacó las referencias: {order.pickedBy}</span>}
          </div>
        </section>
        {branchesOf(order).length > 0 && (
          <div className="branch-status">
            {branchesOf(order).map((b) => (
              <div key={b.id} className="done">
                <strong>{b.name}</strong>
                <span>
                  {b.city} · {b.address}
                </span>
                <small>
                  {order.shipments?.[b.id]
                    ? `${order.shipments[b.id].lonas} ${order.shipments[b.id].lonas === 1 ? 'lona' : 'lonas'} · ${new Date(order.shipments[b.id].at).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' })}`
                    : 'Sin despacho registrado'}
                </small>
              </div>
            ))}
          </div>
        )}
        <p className="wk-caption">Salida confirmada por Bodega. Este estado no confirma la entrega al cliente.</p>
        <h2 className="dispatch-content-title">Contenido enviado a este cliente</h2>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Referencia / prenda</th>
                {sizes.map((size) => (
                  <th key={size}>Talla {size}</th>
                ))}
                <th>Total enviado</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line) => (
                <tr key={lineKey(line)}>
                  <td>
                    <strong>{line.ref}</strong>
                    <small>
                      {line.name} · Color: {line.color || 'Por confirmar'}
                      {line.branch ? ` · ${branchName(order, line.branch)}` : ''}
                    </small>
                  </td>
                  {sizes.map((size) => (
                    <td key={size}>{line.packed[size] || '—'}</td>
                  ))}
                  <td>
                    <strong>{sum(line.packed)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th>Total del envío</th>
                {sizes.map((size) => (
                  <td key={size}>{order.lines.reduce((n, line) => n + line.packed[size], 0)}</td>
                ))}
                <td>{packedUnits(order)} prendas</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {order.instructions && (
          <div className="dispatch-notes">
            <h3>Organización de las lonas</h3>
            <p>{order.instructions}</p>
          </div>
        )}
        <ProcessNotes order={order} send={null} role="warehouse" />
      </>
    );
  if (order) {
    const line = order.lines[lineIndex] || order.lines[0],
      total = orderUnits(order),
      done = packedUnits(order),
      closed = order.status === 'Despachado',
      multi = branchesOf(order),
      lineClosed = closed || !!(line.branch && order.shipments?.[line.branch]);
    return (
      <>
        <Back onClick={() => go(closed ? 'completed' : 'tasks')}>
          Volver a {closed ? 'despachados' : 'la cola de empaque'}
        </Back>
        <PageHead
          title={`${closed ? 'Despacho' : 'Empacar pedido'} ${order.id}`}
          description={`${order.client} · ${order.city}`}
        >
          <Status
            value={
              closed
                ? 'Despachado'
                : order.issue
                  ? 'Incompleto'
                  : done === total
                    ? 'Listo para despachar'
                    : 'En empaque'
            }
          />
        </PageHead>
        <DispatchSeal order={order} />
        <OrderBadges order={order} />
        <OrderNext order={order} />
        <ol className="warehouse-guide" aria-label="Estado del pedido">
          {[
            ['Prendas', `${done} de ${total} empacadas`, done === total],
            ['Destinatario', closed ? 'Verificado' : 'Confirma cliente y destino', closed || checked],
            ['Lonas', closed ? `${order.packages} registradas` : 'Cuenta, rotula y verifica', closed],
            ['Salida', closed ? 'Despacho confirmado' : 'Confirma al terminar', closed],
          ].map(([label, detail, complete], i) => (
            <li key={label} className={complete ? 'is-complete' : ''}>
              <b>{complete ? <Check size={18} /> : i + 1}</b>
              <span>
                <strong>{label}</strong>
                <small>{detail}</small>
              </span>
            </li>
          ))}
        </ol>
        <div className="packing-layout">
          <aside className="packing-context">
            <label className="packing-picker">
              Quién saca las referencias
              <select
                value={order.pickedBy || ''}
                disabled={closed}
                onChange={(e) =>
                  send(
                    'PICKER',
                    { id: order.id, value: e.target.value },
                    `${e.target.value} queda a cargo de este pedido.`,
                  )
                }
              >
                <option value="" disabled>
                  Elige…
                </option>
                {warehousePeople.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <small>Alista, empaca y despacha. Se pide antes de despachar.</small>
            </label>
            <div className="packing-recipient">
              <MapPin size={22} />
              <div>
                <span>Entregar a</span>
                <h2>{order.client}</h2>
                <p>
                  {multi.length
                    ? `${multi.length} tiendas: ${multi.map((b) => b.name).join(', ')}`
                    : order.destination || order.address || 'Destino pendiente de confirmar con Ventas'}
                </p>
                <strong>{order.city}</strong>
              </div>
            </div>
            {order.notes && (
              <div className="packing-customer-note">
                <strong>Indicaciones del cliente</strong>
                <p>{order.notes}</p>
              </div>
            )}
            <ProcessNotes order={order} send={closed ? null : send} role="warehouse" />
            <div className="packing-total">
              <div>
                <strong>
                  {done}
                  <span> / {total}</span>
                </strong>
                <span>prendas empacadas</span>
              </div>
              <progress aria-label="Avance del pedido" max={total} value={done} />
              <p>{total - done ? `Faltan ${total - done} prendas` : 'Todas las prendas están completas'}</p>
            </div>
            <h3>Referencias de este pedido</h3>
            <nav className="packing-lines" aria-label="Referencias por empacar">
              {order.lines.map((l, i) => (
                <button key={lineKey(l)} aria-pressed={lineKey(line) === lineKey(l)} onClick={() => setLineIndex(i)}>
                  <span className="packing-ref-icon">
                    {sum(l.packed) === sum(l.quantities) ? <CheckCircle2 size={22} /> : <Shirt size={22} />}
                  </span>
                  <span>
                    <strong>{l.ref}</strong>
                    <small>
                      {l.name} · {l.color}
                    </small>
                    {l.branch && (
                      <em className="line-store">
                        {branchName(order, l.branch)}
                        {order.shipments?.[l.branch] ? ' · despachada' : ''}
                      </em>
                    )}
                  </span>
                  <b>
                    {sum(l.packed)}/{sum(l.quantities)}
                  </b>
                </button>
              ))}
            </nav>
            <p className="wk-caption">Cada cambio se guarda. Puedes continuar después.</p>
          </aside>
          <section className="packing-work">
            <div className="packing-product">
              <Garment kind={line.kind} />
              <div>
                <span>
                  Referencia {line.ref}
                  {line.branch ? ` · para ${branchName(order, line.branch)}` : ''}
                </span>
                <h2>{line.name}</h2>
                <p>
                  <strong>Color: {line.color || 'Por confirmar'}</strong>
                </p>
                {line.notes && <p>{line.notes}</p>}
                <LocationEditor
                  key={lineKey(line)}
                  value={ops.locations?.[line.ref] || line.location || 'Sin ubicación asignada'}
                  disabled={closed}
                  onSave={(value) => send('LOCATION', { ref: line.ref, value }, 'Ubicación actualizada por Bodega.')}
                />
              </div>
              <div className="packing-product-count">
                <strong>{sum(line.quantities)}</strong>
                <span>prendas solicitadas</span>
              </div>
            </div>
            <button className="wk-btn" onClick={() => go(`sheet/${line.ref}`)}>
              Repartir referencias entre clientes
            </button>
            <div className="packing-instruction">
              <Box size={20} />
              <div>
                <strong>Cuenta las prendas de cada talla y registra el empaque.</strong>
                <span>El botón + suma una prenda. También puedes escribir la cantidad o completar la talla.</span>
              </div>
            </div>
            <div className="packing-size-list">
              {sizes
                .filter((s) => line.quantities[s] > 0)
                .map((size) => {
                  const packed = line.packed[size],
                    needed = line.quantities[size],
                    complete = packed === needed;
                  const pack = (quantity) =>
                    send('PACK', { id: order.id, ref: line.ref, lineId: lineKey(line), size, quantity });
                  return (
                    <div key={size} className={`packing-size ${complete ? 'complete' : ''}`}>
                      <div className="packing-size-label">
                        <span>Talla</span>
                        <strong>{size}</strong>
                      </div>
                      <div className="packing-size-need">
                        <strong>{needed} prendas</strong>
                        <span>
                          {complete ? (
                            <>
                              <Check size={14} />
                              Completa
                            </>
                          ) : (
                            `Faltan ${needed - packed}`
                          )}
                        </span>
                      </div>
                      <div className="packing-stepper">
                        <button
                          aria-label={`Quitar una talla ${size}`}
                          disabled={lineClosed || !packed}
                          onClick={() => pack(packed - 1)}
                        >
                          <Minus size={20} />
                        </button>
                        <input
                          aria-label={`Empacadas talla ${size}`}
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max={needed}
                          step="1"
                          value={packed}
                          disabled={lineClosed}
                          onChange={(e) => pack(Number(e.target.value))}
                        />
                        <button
                          aria-label={`Sumar una talla ${size}`}
                          disabled={lineClosed || complete}
                          onClick={() => pack(packed + 1)}
                        >
                          <Plus size={20} />
                        </button>
                      </div>
                      <button
                        className="wk-btn packing-complete"
                        disabled={lineClosed || complete}
                        onClick={() => pack(needed)}
                      >
                        {complete ? (
                          <>
                            <Check size={17} />
                            Completa
                          </>
                        ) : (
                          'Completar talla'
                        )}
                      </button>
                    </div>
                  );
                })}
            </div>
            <p className="wk-caption">
              Se descuenta de estantería al empacar. Si corriges una cantidad, las prendas regresan a estantería y
              siguen reservadas para este pedido.
            </p>
            {!closed && (
              <>
                <label className="packing-notes">
                  Organización del empaque
                  <textarea
                    rows="2"
                    value={order.instructions}
                    maxLength={1000}
                    placeholder="Ej. una lona por tienda, rotulada con el nombre"
                    onChange={(e) => send('PACK_NOTE', { id: order.id, value: e.target.value })}
                  />
                </label>
                <button
                  className="wk-text-button"
                  onClick={() => {
                    setIssue(order.issue || '');
                    setReporting(!reporting);
                  }}
                >
                  <AlertTriangle size={17} />
                  {order.issue ? 'Revisar novedad reportada' : 'Reportar faltante o novedad'}
                </button>
                {(reporting || order.issue) && (
                  <div className="packing-issue">
                    {order.issue && (
                      <p>
                        <strong>Novedad pendiente:</strong> {order.issue}
                      </p>
                    )}
                    {reporting && (
                      <>
                        <label>
                          Describe qué necesita revisión
                          <textarea
                            rows="2"
                            value={issue}
                            maxLength={1000}
                            onChange={(e) => setIssue(e.target.value)}
                          />
                        </label>
                        <button
                          className="wk-btn"
                          disabled={!issue.trim()}
                          onClick={() => {
                            send('ISSUE', { id: order.id, message: issue }, 'Novedad visible para Ventas.');
                            setReporting(false);
                          }}
                        >
                          Reportar a Ventas
                        </button>
                      </>
                    )}
                    {order.issue && (
                      <button
                        className="wk-btn"
                        onClick={() => {
                          send('ISSUE', { id: order.id, message: '' }, 'Novedad resuelta.');
                          setReporting(false);
                        }}
                      >
                        Marcar novedad resuelta
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
        {!multi.length && !closed && order.lines.length > 1 && <PartialDispatch order={order} send={send} />}
        <section className="packing-finish">
          {multi.length > 0 && !closed ? (
            <BranchDispatch order={order} send={send} />
          ) : (
            <>
              <h2 className="warehouse-finish-title">
                {closed ? 'Salida registrada' : 'Último paso · verificar y despachar'}
              </h2>
              {closed ? (
                <>
                  <CheckCircle2 size={26} />
                  <div>
                    <strong>Pedido despachado</strong>
                    <p>
                      {order.packages || '—'} {order.packages === 1 ? 'lona' : 'lonas'} · {done} prendas. Ventas ya ve
                      el estado actualizado.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="warehouse-dispatch-help">
                      {done !== total
                        ? 'Completa todas las referencias antes de despachar.'
                        : order.issue
                          ? 'Resuelve la novedad reportada para continuar.'
                          : !order.pickedBy
                            ? 'Elige quién saca las referencias.'
                            : !checked
                              ? 'Marca la verificación de destinatario y contenido.'
                              : !Number.isSafeInteger(packages) || packages < 1 || packages > 999
                                ? 'Indica entre 1 y 999 lonas.'
                                : 'Todo listo: puedes confirmar la salida.'}
                    </p>
                    <strong>
                      {done === total ? 'Revisa las lonas y confirma la salida' : `Aún faltan ${total - done} prendas`}
                    </strong>
                    <label className="packing-check">
                      <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
                      Verifiqué el destinatario y el contenido de las lonas
                    </label>
                  </div>
                  <label className="packing-packages">
                    Lonas
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="999"
                      step="1"
                      value={packages}
                      onChange={(e) => setPackages(Number(e.target.value))}
                    />
                    <small>Salen de insumos</small>
                  </label>
                  <button
                    className="wk-btn primary"
                    disabled={
                      done !== total ||
                      !checked ||
                      !!order.issue ||
                      !order.pickedBy ||
                      !Number.isSafeInteger(packages) ||
                      packages < 1 ||
                      packages > 999
                    }
                    onClick={() =>
                      send(
                        'SHIP',
                        { id: order.id, packages, verified: checked },
                        'Despacho confirmado. Las lonas salieron de insumos.',
                      )
                    }
                  >
                    <Package size={20} />
                    Confirmar despacho
                  </button>
                  {order.issue && <p className="wk-error">Resuelve la novedad para confirmar el despacho.</p>}
                </>
              )}
            </>
          )}
        </section>
      </>
    );
  }
  const completed = section === 'completed';
  const queue = visible
    .filter(
      (o) =>
        (completed ? o.status === 'Despachado' : ['En empaque', 'Incompleto'].includes(o.status)) &&
        `${o.id} ${o.invoice || ''} ${o.client} ${o.city} ${o.destination || ''} ${(o.branches || []).map((b) => b.name).join(' ')}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort(completed ? () => 0 : queueOrder);
  if (completed)
    return (
      <>
        <PageHead
          title="Pedidos despachados"
          description="Cada fila es un envío para un cliente. Consulta primero su destino y abre el contenido cuando lo necesites."
        />
        <div className="wk-toolbar">
          <label className="wk-search">
            <Search size={18} />
            <input
              aria-label="Buscar tarea de bodega"
              placeholder="Buscar orden de pedido, cliente o ciudad"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <span>{queue.length} envíos</span>
        </div>
        <div className="wk-table-wrap dispatch-table">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Cliente / orden de pedido</th>
                <th>Destino del envío</th>
                <th>Lonas</th>
                <th>Contenido</th>
                <th>Estado</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>{o.client}</strong>
                    <small>Orden de pedido {o.invoice || o.id.replace('DEMO-', '')}</small>
                  </td>
                  <td>
                    <strong>{o.city}</strong>
                    <small>{o.destination || o.address || 'Dirección no registrada'}</small>
                  </td>
                  <td>
                    <strong>{o.packages || '—'}</strong>
                  </td>
                  <td>
                    {orderUnits(o)} prendas<small>{o.lines.length} referencias</small>
                  </td>
                  <td>
                    <Status value="Despachado" />
                    <small>
                      Finalizado
                      {dispatchState(o).deliveries > 1 ? ` en ${dispatchState(o).deliveries} entregas` : ''}
                    </small>
                  </td>
                  <td>
                    <button className="wk-btn" onClick={() => go(`completed/${o.id}`)}>
                      Ver despacho <ArrowRight size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!queue.length && (
          <Empty title="No hay despachos para mostrar">
            Prueba con otro cliente o orden de pedido. Los pedidos aparecen aquí al confirmar su salida.
          </Empty>
        )}
        <p className="wk-caption">
          Despachado indica salida de Bodega; la entrega al cliente aún no se registra en este demo.
        </p>
      </>
    );
  return (
    <>
      <PageHead
        title={completed ? 'Pedidos despachados' : 'Por empacar'}
        description={
          completed
            ? 'Consulta las salidas que ya completó Bodega.'
            : 'Aquí llega únicamente lo que Ventas autorizó. Despacho inmediato primero; después, la entrega más cercana.'
        }
      />
      <div className="wk-practice">
        <div>
          <strong>{completed ? 'Ejemplo terminado: pedido 401' : 'Empieza aquí: pedido 872 · referencia S6207'}</strong>
          <p>
            {completed
              ? 'Abre el despacho para consultar tallas completas, destinatario y lonas.'
              : 'Abre Comenzar, cuenta una talla y pulsa + o Completar talla. El visto reemplaza la marca en la hoja 7044.'}
          </p>
        </div>
        <button className="wk-btn" onClick={() => go('sheet')}>
          Ver hoja por referencia
        </button>
      </div>
      <div className="wk-toolbar">
        <label className="wk-search">
          <Search size={18} />
          <input
            aria-label="Buscar tarea de bodega"
            placeholder="Buscar pedido, cliente o ciudad"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <span>
          {queue.length} {completed ? 'despachos' : 'tareas'}
        </span>
      </div>
      <div className="packing-queue">
        {queue.map((o) => (
          <button key={o.id} onClick={() => go(`${completed ? 'completed' : 'tasks'}/${o.id}`)}>
            <span className="queue-icon">
              <Package size={28} />
            </span>
            <span className="queue-client">
              <small>
                Pedido {o.id}
                {o.pickedBy ? ` · ${o.pickedBy}` : ''}
              </small>
              <strong>{o.client}</strong>
              <span>
                <MapPin size={14} />
                {o.city}
              </span>
              <OrderBadges order={o} />
            </span>
            <span className="queue-progress">
              <strong>
                {packedUnits(o)} / {orderUnits(o)} prendas
              </strong>
              <progress max={orderUnits(o)} value={packedUnits(o)} />
              <small>
                {o.issue
                  ? 'Novedad pendiente'
                  : `${o.lines.length} referencias · ${orderUnits(o) - packedUnits(o)} prendas por empacar`}
              </small>
              {dispatchState(o).kind === 'parcial' && (
                <em className="queue-partial">
                  Despacho parcial · {dispatchState(o).sentUnits} de {orderUnits(o)} ya salieron
                </em>
              )}
            </span>
            <span className="queue-action">
              {completed ? 'Ver despacho' : packedUnits(o) ? 'Continuar' : 'Comenzar'}
              <ArrowRight size={20} />
            </span>
          </button>
        ))}
      </div>
      {!queue.length && (
        <Empty
          title={query ? 'No hay coincidencias' : completed ? 'Todavía no hay despachos' : 'Todo al día en Bodega'}
        >
          {query
            ? 'Prueba con otro número o cliente.'
            : completed
              ? 'Los pedidos aparecen aquí después de confirmar su salida.'
              : 'Cuando Ventas envíe una orden, aparecerá aquí con destinatario, referencias y cantidades. No tienes que volver a escribirla.'}
        </Empty>
      )}
    </>
  );
}
// Con varias tiendas, cada una sale por separado: sus lonas, su verificación y su despacho.
function BranchDispatch({ order, send }) {
  const [lonas, setLonas] = useState({}),
    [ok, setOk] = useState({});
  return (
    <>
      <h2 className="warehouse-finish-title">Despacho por tienda</h2>
      <p className="warehouse-dispatch-help">
        {!order.pickedBy
          ? 'Elige quién saca las referencias.'
          : order.issue
            ? 'Resuelve la novedad reportada para continuar.'
            : 'Cada tienda sale cuando su empaque está completo. La orden se cierra con la última.'}
      </p>
      <div className="branch-dispatch">
        {branchesOf(order).map((b) => {
          const units = branchUnits(order, b.id),
            packed = branchPacked(order, b.id),
            sent = order.shipments?.[b.id],
            n = lonas[b.id] ?? 1,
            ready =
              packed === units &&
              !order.issue &&
              !!order.pickedBy &&
              ok[b.id] &&
              Number.isSafeInteger(n) &&
              n >= 1 &&
              n <= 999;
          return (
            <div key={b.id} className={sent ? 'done' : ''}>
              <strong>{b.name}</strong>
              <span>{[b.city, b.address].filter(Boolean).join(' · ') || 'Dirección por confirmar'}</span>
              <small>
                {packed} de {units} prendas empacadas
              </small>
              {sent ? (
                <p>
                  <CheckCircle2 size={18} />
                  Despachada · {sent.lonas} {sent.lonas === 1 ? 'lona' : 'lonas'}
                </p>
              ) : (
                <>
                  <label className="packing-check">
                    <input
                      type="checkbox"
                      checked={!!ok[b.id]}
                      onChange={(e) => setOk({ ...ok, [b.id]: e.target.checked })}
                    />
                    Verifiqué tienda y contenido
                  </label>
                  <label>
                    Lonas
                    <input
                      aria-label={`Lonas para ${b.name}`}
                      type="number"
                      min="1"
                      max="999"
                      value={n}
                      onChange={(e) => setLonas({ ...lonas, [b.id]: Number(e.target.value) })}
                    />
                  </label>
                  <button
                    className="wk-btn primary"
                    disabled={!ready}
                    onClick={() =>
                      send(
                        'SHIP',
                        { id: order.id, branch: b.id, packages: n, verified: true },
                        `${b.name} despachada. Las lonas salieron de insumos.`,
                      )
                    }
                  >
                    <Package size={18} />
                    Despachar {b.name}
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
function LocationEditor({ value, onSave, disabled }) {
  const [editing, setEditing] = useState(false),
    [draft, setDraft] = useState(value);
  return (
    <div className="packing-location">
      <MapPin size={17} />
      {editing ? (
        <>
          <input
            aria-label="Ubicación de la referencia"
            value={draft}
            maxLength={100}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            className="wk-btn"
            disabled={!draft.trim()}
            onClick={() => {
              onSave(draft);
              setEditing(false);
            }}
          >
            Guardar
          </button>
          <button className="wk-btn quiet" onClick={() => setEditing(false)}>
            Cancelar
          </button>
        </>
      ) : (
        <>
          <strong>{value}</strong>
          {!disabled && (
            <button
              className="wk-text-button"
              onClick={() => {
                setDraft(value);
                setEditing(true);
              }}
            >
              Cambiar ubicación
            </button>
          )}
        </>
      )}
    </div>
  );
}
function Garment({ kind }) {
  return (
    <div className="packing-illustration" aria-label="Ilustración orientativa de la prenda">
      <svg viewBox="0 0 120 120" role="img">
        <title>Ilustración orientativa, no fotografía del producto</title>
        {kind === 'shorts' ? (
          <path d="M28 25h64l8 70H65l-5-28-5 28H20z M28 37h64 M60 37v30" />
        ) : kind === 'skirt' ? (
          <path d="M40 25h40l23 70H17z M40 37h40 M44 38L35 94 M60 38v57 M76 38l9 56" />
        ) : kind === 'package' ? (
          <path d="M24 35l36-17 36 17v52l-36 17-36-17z M24 35l36 17 36-17 M60 52v52 M42 27l36 17v20" />
        ) : (
          <path d="M40 25l-24 16 12 24 12-7v43h40V58l12 7 12-24-24-16c-3 17-37 17-40 0z" />
        )}
      </svg>
      <small>Guía visual</small>
    </div>
  );
}

// Entrega parcial por referencias (nota del tablero, 28 nov): las referencias completas salen cuando el cliente las
// programó; la orden se cierra con la última entrega.
function PartialDispatch({ order, send }) {
  const shipped = new Set(Object.values(order.shipments || {}).flatMap((x) => x.lines || [])),
    [pick, setPick] = useState({}),
    [lonas, setLonas] = useState(1),
    [ok, setOk] = useState(false);
  const rows = order.lines.map((l) => ({
      l,
      key: lineKey(l),
      done: sum(l.packed) === sum(l.quantities),
      sent: shipped.has(lineKey(l)),
    })),
    chosen = rows.filter((r) => pick[r.key] && r.done && !r.sent).map((r) => r.key),
    partials = Object.entries(order.shipments || {}).filter(([k]) => k.startsWith('parcial-'));
  const ready = chosen.length > 0 && ok && !!order.pickedBy && !order.issue && lonas >= 1 && lonas <= 999;
  return (
    <section className="partial-dispatch">
      <div className="wk-section-head">
        <div>
          <h2>Entregas parciales por referencia</h2>
          <p>Despacha las referencias completas cuando el cliente las programó. La orden se cierra con la última.</p>
        </div>
        {order.deliveryDate && <span className="wk-status">Entrega final {order.deliveryDate}</span>}
      </div>
      <ul className="partial-list">
        {rows.map(({ l, key, done, sent }) => (
          <li key={key} className={sent ? 'sent' : done ? 'ready' : ''}>
            <label className="packing-check">
              <input
                type="checkbox"
                disabled={!done || sent}
                checked={!!pick[key] && !sent}
                onChange={(e) => setPick({ ...pick, [key]: e.target.checked })}
              />
              <span>
                <strong>
                  {l.ref} · {l.color}
                </strong>
                <small>
                  {sum(l.packed)} de {sum(l.quantities)} empacadas
                  {l.scheduled ? ` · programada por el cliente para el ${l.scheduled}` : ''}
                </small>
              </span>
            </label>
            <em>{sent ? 'Ya salió' : done ? 'Lista' : 'Empacando'}</em>
          </li>
        ))}
      </ul>
      {partials.length > 0 && (
        <p className="wk-caption">
          {partials
            .map(([k, x]) => `${k.replace('parcial-', 'Entrega ')}: ${x.lonas} ${x.lonas === 1 ? 'lona' : 'lonas'}`)
            .join(' · ')}
        </p>
      )}
      <div className="partial-actions">
        <label className="packing-check">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          Verifiqué destinatario y contenido
        </label>
        <label>
          Lonas
          <input type="number" min="1" max="999" value={lonas} onChange={(e) => setLonas(Number(e.target.value))} />
        </label>
        <button
          className="wk-btn primary"
          disabled={!ready}
          onClick={() => {
            if (
              send(
                'SHIP',
                { id: order.id, packages: lonas, verified: true, lines: chosen },
                'Entrega parcial despachada. Las lonas salieron de insumos.',
              )
            ) {
              setPick({});
              setOk(false);
            }
          }}
        >
          <Package size={18} />
          Despachar {chosen.length || ''} {chosen.length === 1 ? 'referencia' : 'referencias'}
        </button>
      </div>
    </section>
  );
}

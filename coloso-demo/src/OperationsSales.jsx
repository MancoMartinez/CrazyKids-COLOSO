import { conServidor } from './servidor/modo.js';
import { lineKey, colorKey } from './colorInventory.js';
import React, { useState } from 'react';
import { Plus, Trash2, Send, ArrowRight, Search, FileText, Shirt, FileUp, Zap } from 'lucide-react';
import { OrderNext, PageHead, Back, Status, Empty, History } from './ui/work.jsx';
import {
  paymentState,
  catalog,
  sizes,
  sum,
  newLine,
  exampleDraft,
  draftErrors,
  orderUnits,
  orderTotal,
  available,
  curveFromText,
  priceFor,
  branchesOf,
  branchName,
  queueOrder,
} from './operationsModel.js';
import {
  ClientPayments,
  OrderBadges,
  DeliveryFields,
  BranchFields,
  LineBranch,
  LevelUnits,
  ProcessNotes,
  branchUnits,
  branchPacked,
} from './OrderExtras.jsx';
import SalesImport from './SalesImport.jsx';
import { money } from './model.js';
import { OrderDocument, PrintButton, BlankOrderDocument } from './OperationsDocuments.jsx';

export default function SalesWorkspace({ ops, send, go, section, id, persisted }) {
  const [query, setQuery] = useState(''),
    [errors, setErrors] = useState([]),
    [product, setProduct] = useState(''),
    [preview, setPreview] = useState(false),
    [status, setStatus] = useState('Todos');
  const orders = ops.orders.filter((o) => o.seller === 'Adiela'),
    order = orders.find((o) => o.id === id),
    d = ops.draft;
  const edit = (patch) => send('DRAFT', { draft: { ...d, ...patch } });
  const editLine = (id, patch) =>
    edit({
      lines: d.lines.map((l) => (lineKey(l) === id ? { ...l, ...patch } : l)),
    });
  function submit(e) {
    e.preventDefault();
    const problems = draftErrors(d);
    setErrors(problems);
    if (problems.length) return;
    if (send('SUBMIT', {}, 'Pedido guardado para revisión de Ventas.')) {
      setPreview(false);
      go('orders');
    }
  }
  if (section === 'import') return <SalesImport ops={ops} send={send} go={go} />;
  if (section === 'new')
    return (
      <>
        <Back onClick={() => go('orders')} />
        <PageHead
          title={d.editId ? `Corregir pedido ${d.editId}` : 'Nuevo pedido'}
          description="Conserva la estructura de tu orden en papel. Las referencias vienen del catálogo de Bodega y los precios, de Artículos y precios."
        >
          <span className="wk-saved">
            {conServidor
              ? 'Borrador guardado en tu cuenta'
              : persisted
                ? 'Borrador guardado en este navegador'
                : 'Borrador en esta sesión'}
          </span>
          <PrintButton document={<BlankOrderDocument />}>Orden en blanco</PrintButton>
        </PageHead>
        <form onSubmit={submit} noValidate>
          <div className="sales-document">
            <div className="sales-doc-title">
              <div>
                <FileText size={22} />
                <h2>Orden de pedido</h2>
              </div>
              <span>Adiela · Venta en visita</span>
            </div>
            <div className="wk-form-grid">
              {[
                ['date', 'Fecha', 'date'],
                ['client', 'Cliente *'],
                ['administrator', 'Administrador / contacto'],
                ['city', 'Ciudad *'],
                ['address', 'Dirección de entrega *'],
                ['taxId', 'NIT / C.C.'],
                ['phone', 'Teléfono'],
              ].map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input
                    type={type || 'text'}
                    value={d[key] || ''}
                    maxLength={200}
                    required={['date', 'client', 'city', 'address'].includes(key)}
                    list={key === 'client' ? 'ck-clients' : undefined}
                    onChange={(e) => {
                      const c = key === 'client' && ops.retail.clients.find((x) => x.name === e.target.value);
                      edit(
                        c
                          ? {
                              client: c.name,
                              city: c.city,
                              address: c.address,
                              taxId: c.taxId,
                              phone: c.phone,
                              ...(c.list ? { list: c.list } : {}),
                            }
                          : { [key]: e.target.value },
                      );
                    }}
                  />
                </label>
              ))}
              <datalist id="ck-clients">
                {ops.retail.clients.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.city}
                  </option>
                ))}
              </datalist>
              <label>
                Lista de precios
                <select value={d.list || 'Mayorista 1'} onChange={(e) => edit({ list: e.target.value })}>
                  {ops.retail.lists.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="wk-caption">
              Los precios salen de Artículos y precios en la lista elegida. Un cliente guardado trae su lista.
            </p>
            {d.source?.startsWith('Documento del cliente') && (
              <p className="wk-caption">
                <FileUp size={14} /> {d.source}. Revisa las líneas antes de guardar.
              </p>
            )}
            <DeliveryFields d={d} edit={edit} />
            <BranchFields d={d} edit={edit} />
            <div className="sales-lines-head">
              <h2>Prendas del pedido</h2>
              <button
                type="button"
                className="wk-btn quiet"
                onClick={() => {
                  edit(exampleDraft());
                  setErrors([]);
                }}
              >
                Cargar ejemplo 7043
              </button>
            </div>
            <div className="wk-catalog-add">
              <label>
                <Search size={18} />
                <select
                  aria-label="Buscar referencia del catálogo"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                >
                  <option value="">Selecciona código o referencia…</option>
                  {catalog.map((p) => {
                    const v = priceFor(ops, p.ref, d.list || 'Mayorista 1');
                    return (
                      <option value={p.ref} key={p.ref}>
                        {p.ref} · {p.name} · {v ? money(v) : 'sin precio en la lista'}
                      </option>
                    );
                  })}
                </select>
              </label>
              <button
                className="wk-btn"
                type="button"
                disabled={!product}
                onClick={() => {
                  edit({ lines: [...d.lines, newLine(product)] });
                  setProduct('');
                }}
              >
                <Plus size={18} />
                Agregar referencia
              </button>
            </div>
            {d.lines.map((l) => (
              <section className="sales-line" key={lineKey(l)}>
                <div className="sales-line-title">
                  <span className="wk-garment">
                    <Shirt size={26} />
                  </span>
                  <div>
                    <strong>{l.ref}</strong>
                    <h3>{l.name}</h3>
                  </div>
                  <div className="sales-unit-price">
                    <small>
                      {l.priceList
                        ? `Valor unitario · ${l.priceList}`
                        : 'Valor ilustrativo · falta fijarlo en Artículos y precios'}
                    </small>
                    <strong>{money(l.price)}</strong>
                    <PriceKey line={l} send={send} />
                  </div>
                  <button
                    type="button"
                    className="wk-icon-button"
                    aria-label={`Eliminar ${l.ref}`}
                    onClick={() =>
                      edit({
                        lines: d.lines.filter((x) => lineKey(x) !== lineKey(l)),
                      })
                    }
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <LineBranch d={d} l={l} edit={edit} editLine={editLine} lineKey={lineKey} />
                <label className="curve-quick">
                  Curva rápida, como en el talonario
                  <input
                    aria-label={`${l.ref} curva rápida`}
                    placeholder="4-6=1xT 8-16=2xT"
                    maxLength={80}
                    onChange={(e) => {
                      const q = curveFromText(e.target.value);
                      if (q) editLine(lineKey(l), { quantities: q });
                    }}
                  />
                  <small>También «4=2», «10-16 2xT» o «4-8/2». Llena las casillas de abajo.</small>
                </label>
                <LevelUnits ops={ops} d={d} l={l} apply={(quantities) => editLine(lineKey(l), { quantities })} />
                <div className="sales-sizes">
                  {sizes.map((size) => (
                    <label key={size}>
                      <span>Talla {size}</span>
                      <input
                        aria-label={`${l.ref} talla ${size}`}
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="1000"
                        step="1"
                        value={l.quantities[size]}
                        onChange={(e) =>
                          editLine(lineKey(l), {
                            quantities: {
                              ...l.quantities,
                              [size]: Number(e.target.value),
                            },
                          })
                        }
                      />
                      <small className={l.quantities[size] > available(ops, l.ref, size, l.color) ? 'shortage' : ''}>
                        {available(ops, l.ref, size, l.color)} disponibles en este color
                      </small>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  className="wk-text-button"
                  onClick={() =>
                    edit({
                      lines: [...d.lines, { ...newLine(l.ref), color: '' }],
                    })
                  }
                >
                  <Plus size={16} />
                  Agregar esta referencia en otro color
                </button>
                <div className="sales-line-foot">
                  <label>
                    Color
                    <input
                      list={`colors-${lineKey(l)}`}
                      value={l.color || ''}
                      placeholder="Un color por línea, ej. azul"
                      maxLength={200}
                      onChange={(e) => editLine(lineKey(l), { color: e.target.value })}
                    />
                    <datalist id={`colors-${lineKey(l)}`}>
                      {Object.keys(ops.colorStock?.[l.ref] || {}).map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </label>
                  <label>
                    Acabado / detalle
                    <input
                      value={l.notes}
                      placeholder="Ej. No café, no beige"
                      maxLength={200}
                      onChange={(e) => editLine(lineKey(l), { notes: e.target.value })}
                    />
                  </label>
                  <label>
                    Fecha programada por el cliente
                    <input
                      type="date"
                      value={l.scheduled || ''}
                      min={d.date}
                      max={d.deliveryDate || undefined}
                      onChange={(e) => editLine(lineKey(l), { scheduled: e.target.value })}
                    />
                    <small>Opcional · para entregas parciales</small>
                  </label>
                  <div>
                    <span>{sum(l.quantities)} prendas</span>
                    <strong>{money(sum(l.quantities) * l.price)}</strong>
                  </div>
                </div>
              </section>
            ))}
            {!d.lines.length && (
              <Empty title="Agrega la primera referencia">Busca el código en el catálogo para elegir las tallas.</Empty>
            )}
            <label className="sales-observations">
              Observaciones del cliente
              <textarea value={d.notes} rows="2" maxLength={1000} onChange={(e) => edit({ notes: e.target.value })} />
            </label>
            <p className="wk-caption">
              Una línea por referencia y color. “Por confirmar” identifica el saldo antiguo que Bodega aún debe
              clasificar. Enviar el pedido no descuenta existencias; Ventas valida y reserva antes de pasarlo a Bodega.
            </p>
          </div>
          {errors.length > 0 && (
            <div className="wk-error" role="alert">
              <strong>Completa el pedido antes de enviarlo</strong>
              <ul>
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="sales-submit">
            <div>
              <span>
                {orderUnits(d)} prendas · {d.lines.length} referencias
              </span>
              <strong>{money(orderTotal(d))}</strong>
            </div>
            <button type="button" className="wk-btn" onClick={() => setPreview(!preview)}>
              <FileText size={18} />
              {preview ? 'Cerrar vista previa' : 'Ver copia del pedido'}
            </button>
            <button className="wk-btn primary" type="submit">
              <Send size={18} />
              Guardar para revisión
            </button>
          </div>
        </form>
        {preview && (
          <section className="wk-document-preview">
            <div className="wk-section-head">
              <h2>Copia para el cliente</h2>
              <PrintButton document={<OrderDocument order={d} />} />
            </div>
            <OrderDocument order={d} />
          </section>
        )}
      </>
    );
  if (id && !order) return <Empty title="Pedido no disponible">Este pedido no pertenece al perfil de Adiela.</Empty>;
  if (order) {
    const multi = branchesOf(order);
    return (
      <>
        <Back onClick={() => go('orders')} />
        <PageHead title={`Pedido ${order.id}`} description={`${order.client} · ${order.city}`}>
          <Status value={order.status} />
        </PageHead>
        <OrderBadges order={order} />
        <OrderNext order={order} />
        {['En revisión', 'En empaque', 'Incompleto'].includes(order.status) && (
          <label className="sales-urgent compact">
            <input
              type="checkbox"
              checked={!!order.urgent}
              onChange={(e) =>
                send(
                  'URGENT',
                  { id: order.id, value: e.target.checked },
                  e.target.checked
                    ? 'Marcado como despacho inmediato. Bodega lo ve primero.'
                    : 'Despacho inmediato retirado.',
                )
              }
            />
            <span>
              <strong>
                <Zap size={16} />
                Despacho inmediato
              </strong>
            </span>
          </label>
        )}
        <div className="wk-handoff">
          <CheckIcon />
          <div>
            <strong>
              {order.status === 'En revisión'
                ? 'Pedido pendiente de revisión y envío'
                : order.status === 'Incompleto'
                  ? 'Pedido incompleto: revisa la novedad de Bodega'
                  : order.status === 'En empaque'
                    ? 'Bodega está preparando el pedido'
                    : order.status === 'Despachado'
                      ? 'Pedido despachado'
                      : 'El pedido requiere un ajuste'}
            </strong>
            <p>
              {order.status === 'Incompleto'
                ? order.issue
                : order.status === 'Devuelto'
                  ? order.returnReason
                  : 'La información del cliente y las prendas se conserva en la misma orden.'}
            </p>
          </div>
        </div>
        {order.status === 'Devuelto' && (
          <button
            className="wk-btn primary"
            onClick={() => {
              if (send('EDIT_RETURNED', { id: order.id })) go('new');
            }}
          >
            Corregir pedido
          </button>
        )}
        <section className="sales-order-breakdown">
          <h2>Prendas de este pedido</h2>
          <p>Cada columna es una talla. Los números son prendas para {order.client}.</p>
          {multi.length > 0 && (
            <div className="branch-status">
              {multi.map((b) => (
                <div key={b.id} className={order.shipments?.[b.id] ? 'done' : ''}>
                  <strong>{b.name}</strong>
                  <span>{b.city}</span>
                  <small>
                    {order.shipments?.[b.id]
                      ? `Despachada · ${order.shipments[b.id].lonas} ${order.shipments[b.id].lonas === 1 ? 'lona' : 'lonas'}`
                      : `${branchPacked(order, b.id)} de ${branchUnits(order, b.id)} empacadas`}
                  </small>
                </div>
              ))}
            </div>
          )}
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  {multi.length > 0 && <th>Tienda</th>}
                  <th>Referencia</th>
                  {sizes.map((s) => (
                    <th key={s}>Talla {s}</th>
                  ))}
                  <th>Total prendas</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((l) => (
                  <tr key={lineKey(l)}>
                    {multi.length > 0 && <td>{branchName(order, l.branch)}</td>}
                    <td>
                      <strong>{l.ref}</strong>
                      <small>
                        {l.name} · Color: {l.color || 'Por confirmar'}
                      </small>
                      {l.notes && <small>{l.notes}</small>}
                      {l.scheduled && <small>Programada por el cliente: {l.scheduled}</small>}
                    </td>
                    {sizes.map((s) => (
                      <td key={s}>{l.quantities[s] || '—'}</td>
                    ))}
                    <td>
                      <strong>{sum(l.quantities)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  {multi.length > 0 && <td />}
                  <th>Total del pedido</th>
                  {sizes.map((s) => (
                    <td key={s}>{order.lines.reduce((n, l) => n + l.quantities[s], 0)}</td>
                  ))}
                  <td>
                    <strong>{orderUnits(order)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
        <div className="wk-section-head">
          <h2>Copia del pedido</h2>
          <PrintButton document={<OrderDocument order={order} />} />
        </div>
        <OrderDocument order={order} />
        <p className="wk-caption">
          Elige “Guardar como PDF” en la ventana de impresión para entregar o compartir el archivo con el cliente.
        </p>
        <ClientPayments order={order} send={send} />
        <ProcessNotes order={order} send={order.status === 'Devuelto' ? null : send} role="sales" />
        <History ops={ops} id={order.id} />
      </>
    );
  }
  const filtered = orders.filter(
    (o) =>
      (status === 'Todos' || o.status === status) && `${o.id} ${o.client}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHead
        title="Mis pedidos"
        description="Toma el pedido en la visita y consulta cómo avanza, sin volver a escribirlo."
      >
        <PrintButton document={<BlankOrderDocument />}>Orden en blanco</PrintButton>
        <button className="wk-btn" onClick={() => go('import')}>
          <FileUp size={18} />
          Pedido del cliente
        </button>
        <button className="wk-btn primary" onClick={() => go('new')}>
          <Plus size={18} />
          Nuevo pedido
        </button>
      </PageHead>
      <div className="wk-practice">
        <div>
          <strong>Prueba tu trabajo como Adiela</strong>
          <p>
            Completa una orden con datos de muestra, envíala y guarda la copia en PDF. También tienes un pedido devuelto
            para practicar una corrección.
          </p>
        </div>
        <button
          className="wk-btn"
          onClick={() => {
            if (!d.client && !d.editId && !orderUnits(d)) edit(exampleDraft());
            go('new');
          }}
        >
          {d.client || orderUnits(d) ? 'Continuar borrador' : 'Abrir ejemplo editable'}
        </button>
      </div>
      <div className="wk-toolbar">
        <label className="wk-search">
          <Search size={18} />
          <input
            aria-label="Buscar mis pedidos"
            placeholder="Buscar cliente o número de pedido"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Estado del pedido" value={status} onChange={(e) => setStatus(e.target.value)}>
          {['Todos', 'En revisión', 'En empaque', 'Incompleto', 'Despachado', 'Devuelto'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span>{orders.length} pedidos de Adiela</span>
      </div>
      <div className="wk-table-wrap">
        <table className="wk-table order-ledger">
          <thead>
            <tr>
              <th>Pedido / cliente</th>
              <th>Fecha</th>
              <th>Referencias / prendas</th>
              <th>Valor del pedido</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>
                    <span className="ledger-no">{o.id}</span> · {o.client}
                  </strong>
                  <small>{o.city}</small>
                  <OrderBadges order={o} />
                </td>
                <td>{o.date}</td>
                <td>
                  <strong>{o.lines.length} referencias</strong>
                  <small>{orderUnits(o)} prendas en total</small>
                </td>
                <td>
                  {money(orderTotal(o))}
                  <small className="pay-mini">{paymentState(o).label}</small>
                </td>
                <td>
                  <Status value={o.status} />
                </td>
                <td>
                  <button
                    className="wk-btn quiet"
                    aria-label={`Ver pedido ${o.id}`}
                    onClick={() => go(`orders/${o.id}`)}
                  >
                    Ver pedido <ArrowRight size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <Empty title="No hay pedidos para mostrar">Crea un pedido o ajusta la búsqueda.</Empty>}
      <p className="wk-caption">
        La copia conserva los campos del formato 7043: código, referencia, tallas, cantidad y valores.
      </p>
    </>
  );
}
function CheckIcon() {
  return <Send size={22} />;
}

// Cambiar el precio de una línea con la llave de autorización de Martha (Juan, 3 de diciembre).
function PriceKey({ line, send }) {
  const [open, setOpen] = useState(false),
    [price, setPrice] = useState(''),
    [key, setKey] = useState('');
  if (!open)
    return (
      <button type="button" className="wk-text-button price-key-open" onClick={() => setOpen(true)}>
        {line.override ? 'Precio autorizado · cambiar' : 'Cambiar precio con llave'}
      </button>
    );
  return (
    <div className="price-key">
      <label>
        Nuevo precio
        <input type="number" min="1" step="100" value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label>
        Llave de Martha
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="wk-btn primary"
        disabled={!(Number(price) > 0) || !key}
        onClick={() => {
          if (
            send(
              'PRICE_OVERRIDE',
              { line: lineKey(line), price: Number(price), authKey: key },
              'Precio autorizado por Martha.',
            )
          ) {
            setOpen(false);
            setKey('');
          }
        }}
      >
        Autorizar
      </button>
      {line.override && (
        <button
          type="button"
          className="wk-text-button"
          disabled={!key}
          onClick={() =>
            send(
              'PRICE_OVERRIDE',
              { line: lineKey(line), price: null, authKey: key },
              'Vuelve el precio de la lista.',
            ) && setOpen(false)
          }
        >
          Volver al precio de la lista
        </button>
      )}
      <button type="button" className="wk-text-button" onClick={() => setOpen(false)}>
        Cancelar
      </button>
    </div>
  );
}

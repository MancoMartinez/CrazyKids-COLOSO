import React, { useState } from 'react';
import { Zap, CalendarClock, Store, Plus, Trash2, MessageSquarePlus, Scale } from 'lucide-react';
import { levelUnits, branchesOf, deliveryText, daysLeft, sizes, sum, paymentState } from './operationsModel.js';
import { money } from './model.js';

// Marcas visibles en Ventas y Bodega: despacho inmediato, fecha de entrega al cliente y número de tiendas.
export function OrderBadges({ order: o }) {
  const d = daysLeft(o.deliveryDate),
    b = branchesOf(o).length;
  return (
    <span className="order-badges">
      {o.urgent && (
        <b className="badge-urgent">
          <Zap size={14} />
          Despacho inmediato
        </b>
      )}
      {o.deliveryDate && (
        <b className={`badge-date ${d != null && d < 0 ? 'late' : d != null && d <= 3 ? 'soon' : ''}`}>
          <CalendarClock size={14} />
          {deliveryText(o.deliveryDate)}
        </b>
      )}
      {b > 0 && (
        <b className="badge-stores">
          <Store size={14} />
          {b} tiendas
        </b>
      )}
    </span>
  );
}

export function DeliveryFields({ d, edit }) {
  return (
    <div className="sales-delivery">
      <label>
        Fecha de entrega final
        <input
          type="date"
          value={d.deliveryDate || ''}
          min={d.date}
          onChange={(e) => edit({ deliveryDate: e.target.value })}
        />
        <small>
          La fecha en que el cliente recibe todo. Cada referencia puede llevar su fecha programada para entregas
          parciales.
        </small>
      </label>
      <label className="sales-urgent">
        <input type="checkbox" checked={!!d.urgent} onChange={(e) => edit({ urgent: e.target.checked })} />
        <span>
          <strong>
            <Zap size={16} />
            Despacho inmediato
          </strong>
          <small>Bodega lo prepara antes que los demás.</small>
        </span>
      </label>
    </div>
  );
}

// Un pedido para varias tiendas del mismo cliente: una sola orden y un solo cobro; Bodega empaca y despacha cada tienda por separado.
export function BranchFields({ d, edit }) {
  const branches = d.branches || [],
    on = branches.length > 0;
  const nextId = () => {
    let n = 1;
    while (branches.some((b) => b.id === `T${n}`)) n++;
    return `T${n}`;
  };
  const setB = (id, patch) => edit({ branches: branches.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  function toggle(checked) {
    if (checked) {
      const list = [
        { id: 'T1', name: '', city: d.city || '', address: d.address || '' },
        { id: 'T2', name: '', city: '', address: '' },
      ];
      edit({ branches: list, lines: d.lines.map((l) => ({ ...l, branch: 'T1' })) });
    } else
      edit({
        branches: [],
        lines: d.lines.map((l) => {
          const { branch, ...rest } = l;
          return rest;
        }),
      });
  }
  return (
    <section className="sales-branches">
      <label className="sales-urgent">
        <input type="checkbox" checked={on} onChange={(e) => toggle(e.target.checked)} />
        <span>
          <strong>
            <Store size={16} />
            Pedido para varias tiendas del mismo cliente
          </strong>
          <small>Una sola orden y un solo cobro. Bodega empaca y despacha cada tienda por separado.</small>
        </span>
      </label>
      {on && (
        <>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Tienda</th>
                  <th>Ciudad</th>
                  <th>Dirección de entrega</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {branches.map((b, i) => (
                  <tr key={b.id}>
                    <td>
                      <input
                        aria-label={`Nombre de la tienda ${i + 1}`}
                        value={b.name}
                        maxLength={200}
                        placeholder={`Ej. ${['Barranquilla', 'Lorica', 'Fusa', 'Cajicá'][i % 4]}`}
                        onChange={(e) => setB(b.id, { name: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`Ciudad de la tienda ${i + 1}`}
                        value={b.city}
                        maxLength={200}
                        onChange={(e) => setB(b.id, { city: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`Dirección de la tienda ${i + 1}`}
                        value={b.address}
                        maxLength={200}
                        onChange={(e) => setB(b.id, { address: e.target.value })}
                      />
                    </td>
                    <td>
                      {branches.length > 2 && !d.lines.some((l) => l.branch === b.id) && (
                        <button
                          type="button"
                          className="wk-icon-button"
                          aria-label={`Quitar tienda ${i + 1}`}
                          onClick={() => edit({ branches: branches.filter((x) => x.id !== b.id) })}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            className="wk-text-button"
            disabled={branches.length >= 30}
            onClick={() => edit({ branches: [...branches, { id: nextId(), name: '', city: '', address: '' }] })}
          >
            <Plus size={16} />
            Agregar tienda
          </button>
        </>
      )}
    </section>
  );
}

// Selector de tienda de una línea y copia de la línea a las demás tiendas («igual», como en el talonario).
export function LineBranch({ d, l, edit, editLine, lineKey }) {
  const branches = d.branches || [];
  if (branches.length < 2) return null;
  const missing = branches.filter(
    (b) => !d.lines.some((x) => x.ref === l.ref && x.color === l.color && x.branch === b.id),
  );
  const copy = (list) =>
    edit({
      lines: [...d.lines, ...list.map((b) => ({ ...l, id: undefined, branch: b.id, quantities: { ...l.quantities } }))],
    });
  return (
    <div className="line-branch">
      <label>
        Tienda
        <select value={l.branch || ''} onChange={(e) => editLine(lineKey(l), { branch: e.target.value })}>
          <option value="">Elige la tienda…</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name || `Tienda ${b.id.slice(1)}`}
            </option>
          ))}
        </select>
      </label>
      {missing.length > 0 && (
        <>
          <button type="button" className="wk-btn quiet" onClick={() => copy(missing.slice(0, 1))}>
            Copiar a {missing[0].name || 'otra tienda'}
          </button>
          {missing.length > 1 && (
            <button type="button" className="wk-btn quiet" onClick={() => copy(missing)}>
              Igual para todas
            </button>
          )}
        </>
      )}
    </div>
  );
}

// Pedir por unidades: el total se reparte entre tallas según el inventario disponible.
export function LevelUnits({ ops, d, l, apply }) {
  const [units, setUnits] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [msg, setMsg] = useState('');
  const n = Number(units),
    ok = Number.isSafeInteger(n) && n > 0 && n <= 5000 && (!from || !to || Number(from) <= Number(to));
  return (
    <div className="level-units">
      <Scale size={18} />
      <label>
        Pedir por unidades
        <input
          aria-label={`${l.ref} unidades a nivelar`}
          type="number"
          inputMode="numeric"
          min="1"
          max="5000"
          value={units}
          placeholder="Ej. 24"
          onChange={(e) => {
            setUnits(e.target.value);
            setMsg('');
          }}
        />
      </label>
      <label>
        Desde talla
        <select aria-label={`${l.ref} desde talla`} value={from} onChange={(e) => setFrom(e.target.value)}>
          <option value="">Todas</option>
          {sizes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Hasta talla
        <select aria-label={`${l.ref} hasta talla`} value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Todas</option>
          {sizes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="wk-btn"
        disabled={!ok}
        onClick={() => {
          const r = levelUnits(ops, d.lines, l, n, from, to);
          apply(r.quantities);
          setMsg(
            r.missing
              ? `Se repartieron ${r.placed} de ${n}. Faltan ${r.missing} por inventario en este color.`
              : `Se repartieron ${n} prendas entre ${sizes.filter((s) => r.quantities[s]).length} tallas.`,
          );
        }}
      >
        Nivelar
      </button>
      {msg && <small role="status">{msg}</small>}
    </div>
  );
}

// Detalles que surgen en el proceso: Ventas y Bodega escriben en la misma orden.
export function ProcessNotes({ order, send, role }) {
  const [text, setText] = useState(''),
    log = order.log || [];
  return (
    <section className="process-notes">
      <h3>
        <MessageSquarePlus size={18} />
        Detalles del proceso
      </h3>
      {log.length ? (
        <ol>
          {log.map((x, i) => (
            <li key={i}>
              <strong>{x.by}</strong>
              <time>
                {new Date(x.at).toLocaleString('es-CO', {
                  timeZone: 'America/Bogota',
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </time>
              <p>{x.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="wk-caption">Sin detalles todavía. Lo que escriba Ventas lo ve Bodega, y al revés.</p>
      )}
      {send && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              send(
                'NOTE',
                { id: order.id, text },
                role === 'warehouse' ? 'Detalle visible para Ventas.' : 'Detalle visible para Bodega.',
              )
            )
              setText('');
          }}
        >
          <label>
            Agregar un detalle
            <input
              value={text}
              maxLength={500}
              placeholder={
                role === 'warehouse'
                  ? 'Ej. La talla 4 sale en el siguiente despacho'
                  : 'Ej. Despachos parciales desde el 15'
              }
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button className="wk-btn" disabled={!text.trim()}>
            Anotar
          </button>
        </form>
      )}
    </section>
  );
}

export const branchUnits = (o, id) => o.lines.filter((l) => l.branch === id).reduce((n, l) => n + sum(l.quantities), 0);
export const branchPacked = (o, id) =>
  o.lines.filter((l) => l.branch === id).reduce((n, l) => n + sum(l.packed || {}), 0);

// Pagos del cliente mayorista 50/50 (Juan, 3 de diciembre): abono del 50 %, saldo y cada pago con quién lo registró.
export function ClientPayments({ order, send, canPay = true }) {
  const st = paymentState(order),
    [amount, setAmount] = useState(''),
    [method, setMethod] = useState('Transferencia'),
    [note, setNote] = useState('');
  const suggestion = st.paid < st.half ? st.half - st.paid : st.due;
  const pct = st.total ? Math.min(100, Math.round((st.paid / st.total) * 100)) : 0;
  return (
    <section className="client-pay">
      <div className="wk-section-head">
        <div>
          <h2>Pagos del cliente · 50/50</h2>
          <p>
            Total {money(st.total)} · abono del 50 % {money(st.half)} · pagado {money(st.paid)} ·{' '}
            <strong>saldo {money(st.due)}</strong>
          </p>
        </div>
        <span className={`wk-status ${st.label === 'Pagado' ? 'success' : st.paid ? 'active' : 'warning'}`}>
          {st.label}
        </span>
      </div>
      <div className="pay-track" style={{ '--p': pct / 100 }} aria-hidden="true">
        <span className="pay-half" />
      </div>
      {(order.payments || []).length > 0 && (
        <ol className="pay-list">
          {order.payments.map((x) => (
            <li key={x.id} className={x.voided ? 'voided' : ''}>
              <strong>{money(x.amount)}</strong> · {x.at.slice(0, 10)} · {x.method || 'Sin medio'} · {x.by}
              {x.note && <small> · {x.note}</small>}
              {x.voided ? (
                <small> · Anulado: {x.voided.reason}</small>
              ) : (
                canPay && (
                  <VoidWithKey
                    onConfirm={(authKey, reason) =>
                      send(
                        'PAYMENT_VOID',
                        { id: order.id, paymentId: x.id, authKey, reason },
                        'Pago anulado con la llave de Martha.',
                      )
                    }
                  />
                )
              )}
            </li>
          ))}
        </ol>
      )}
      {canPay && st.due > 0 && order.status !== 'Devuelto' && (
        <div className="pay-row">
          <label>
            Valor · COP
            <input
              type="number"
              min="1"
              max={st.due}
              step="1"
              placeholder={String(suggestion)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label>
            Medio
            <input maxLength={60} value={method} onChange={(e) => setMethod(e.target.value)} />
          </label>
          <label>
            Nota
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button
            type="button"
            className="wk-btn"
            onClick={() => setAmount(String(suggestion))}
            title="Completa el valor sugerido"
          >
            {st.paid < st.half ? 'Abono 50 %' : 'Saldo'} · {money(suggestion)}
          </button>
          <button
            className="wk-btn primary"
            disabled={!(Number(amount) > 0 && Number(amount) <= st.due)}
            onClick={() => {
              if (send('PAYMENT', { id: order.id, amount: Number(amount), method, note }, 'Pago registrado.')) {
                setAmount('');
                setNote('');
              }
            }}
          >
            Registrar pago
          </button>
        </div>
      )}
    </section>
  );
}

// Anular algo ya registrado (un pago): pide el motivo y la llave de autorización de Martha.
export function VoidWithKey({ onConfirm }) {
  const [open, setOpen] = useState(false),
    [reason, setReason] = useState(''),
    [key, setKey] = useState('');
  if (!open)
    return (
      <button type="button" className="wk-text-button" onClick={() => setOpen(true)}>
        Anular
      </button>
    );
  return (
    <span className="void-key">
      <input
        aria-label="Motivo"
        placeholder="Motivo"
        maxLength={200}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <input
        aria-label="Llave de Martha"
        placeholder="Llave"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        value={key}
        onChange={(e) => setKey(e.target.value)}
      />
      <button
        type="button"
        className="wk-btn"
        disabled={!reason.trim() || !key}
        onClick={() => onConfirm(key, reason.trim()) && setOpen(false)}
      >
        Anular con llave
      </button>
      <button type="button" className="wk-text-button" onClick={() => setOpen(false)}>
        Cancelar
      </button>
    </span>
  );
}

import React, { useState } from 'react';
import { PageHead, Empty } from './ui/work.jsx';
import { money } from './model.js';
import { realData, supplyAvailable, cutNumber } from './productionModel.js';
import { fmt } from './ProductionStations.jsx';

const tabs = [
  ['stock', 'Inventario de insumos'],
  ['outs', 'Salidas por corte'],
  ['deliveries', 'Entregas Rollis'],
  ['bills', 'Remisiones por pagar'],
];
const has = (row, term) => !term || Object.values(row).join(' ').toLowerCase().includes(term);
const date = (v) => (/^\d{4}-\d\d-\d\d$/.test(v || '') ? fmt(v) : v || '—');

// Producción ve cantidades y salidas; precios y remisiones por pagar solo Administración (reunión del 12 nov).
export default function Supplies({ ops, send, seesMoney = true }) {
  const p = ops.production,
    [tab, setTab] = useState('stock'),
    [category, setCategory] = useState(realData.supplies[0].name),
    [search, setSearch] = useState(''),
    [picked, setPicked] = useState(null),
    [status, setStatus] = useState('Todas'),
    [limit, setLimit] = useState(100);
  const term = search.trim().toLowerCase(),
    cat = realData.supplies.find((c) => c.name === category),
    outs = p.supplyOuts || [];
  const spent = (item, size) =>
    outs
      .filter((o) => o.category === cat.name && o.ref === item.r && (o.size || '') === (size || ''))
      .reduce((n, o) => n + o.qty, 0);
  const items = cat.items.filter((i) => !term || `${i.r} ${i.m || ''} ${i.note || ''}`.toLowerCase().includes(term));
  const kardex = realData.kardex.filter((k) => has(k, term)),
    deliveries = realData.deliveries.filter((d) => has(d, term)),
    bills = realData.bills.filter((b) => (status === 'Todas' || b.status === status) && has(b, term));
  const owed = realData.bills.filter((b) => b.status === 'DEBE').reduce((n, b) => n + b.value, 0),
    paid = realData.bills.filter((b) => b.status === 'CANCELADO').reduce((n, b) => n + b.value, 0);
  return (
    <>
      <PageHead
        title="Insumos"
        description="Inventario, salidas por corte y remisiones, cargados de INSUMOS CRAZY 2026 y REMISIONES 2026. No hay ficha técnica por referencia: cada salida se registra contra el corte."
      />
      <nav className="reference-tabs">
        {tabs
          .filter(([k]) => seesMoney || k !== 'bills')
          .map(([k, label]) => (
            <button
              key={k}
              aria-pressed={k === tab}
              onClick={() => {
                setTab(k);
                setSearch('');
                setLimit(100);
              }}
            >
              <strong>{label}</strong>
              <span>
                {k === 'stock'
                  ? `${realData.supplies.reduce((n, c) => n + c.items.length, 0)} referencias`
                  : k === 'outs'
                    ? `${outs.length} nuevas · ${realData.kardex.length} del Excel`
                    : k === 'deliveries'
                      ? `${realData.deliveries.length} entregas`
                      : `${realData.bills.length} remisiones`}
              </span>
            </button>
          ))}
      </nav>
      <div className="wk-toolbar">
        {tab === 'stock' && (
          <label>
            Categoría
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPicked(null);
              }}
            >
              {realData.supplies.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} · {c.items.length}
                </option>
              ))}
            </select>
          </label>
        )}
        {tab === 'bills' && (
          <label>
            Estado
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option>Todas</option>
              <option>DEBE</option>
              <option>CANCELADO</option>
            </select>
          </label>
        )}
        <label>
          Buscar
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <span>Valores tal como están en el Excel</span>
      </div>
      {tab === 'stock' && (
        <>
          {picked && (
            <SupplyOut
              key={picked.item.r + (picked.size || '')}
              p={p}
              cat={cat}
              {...picked}
              send={send}
              close={() => setPicked(null)}
            />
          )}
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Ref. {cat.name}</th>
                  {cat.bySize ? (
                    <th>Talla</th>
                  ) : (
                    <>
                      {seesMoney && <th>Precio</th>}
                      <th>Remisión</th>
                    </>
                  )}
                  <th>Cantidad en el Excel</th>
                  <th>Salidas registradas aquí</th>
                  <th>Saldo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {cat.bySize
                  ? items.flatMap((i) =>
                      Object.entries(i.sizes).map(([size, n]) => (
                        <tr key={i.r + size}>
                          <td>
                            <strong>{i.r}</strong>
                          </td>
                          <td>{size}</td>
                          <td>{n}</td>
                          <td>{spent(i, size) || '—'}</td>
                          <td>
                            <strong>{supplyAvailable(p, cat.name, i, size)}</strong>
                          </td>
                          <td>
                            <button className="wk-btn" onClick={() => setPicked({ item: i, size })}>
                              Registrar salida
                            </button>
                          </td>
                        </tr>
                      )),
                    )
                  : items.map((i) => (
                      <tr key={i.r}>
                        <td>
                          <strong>{i.r}</strong>
                          {i.note && <small>{i.note}</small>}
                        </td>
                        {seesMoney && <td>{i.p ? money(i.p) : 'Sin precio'}</td>}
                        <td>{i.m || '—'}</td>
                        <td>{i.c ?? i.t ?? 'Sin cantidad'}</td>
                        <td>{spent(i) || '—'}</td>
                        <td>
                          <strong>{supplyAvailable(p, cat.name, i) ?? 'No calculable'}</strong>
                        </td>
                        <td>
                          <button className="wk-btn" onClick={() => setPicked({ item: i })}>
                            Registrar salida
                          </button>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
          <p className="wk-caption">
            Las fotos del Excel no se cargaron (pesan 490 MB). El saldo descuenta solo las salidas registradas en esta
            aplicación; las cantidades escritas como texto («2 LB», «1 PAQ») no se pueden restar.
          </p>
        </>
      )}
      {tab === 'outs' && (
        <>
          {outs.length > 0 && (
            <>
              <h2 className="wk-subheading">Registradas aquí</h2>
              <div className="wk-table-wrap">
                <table className="wk-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Insumo</th>
                      <th>Cantidad</th>
                      <th>Corte / destino</th>
                      <th>Entregado a</th>
                      <th>Nota</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outs
                      .slice()
                      .reverse()
                      .map((o) => (
                        <tr key={o.id}>
                          <td>{fmt(o.at)}</td>
                          <td>
                            {o.category} {o.ref}
                            {o.size && ` · ${o.size}`}
                          </td>
                          <td>{o.qty}</td>
                          <td>{o.destination}</td>
                          <td>{o.owner}</td>
                          <td>{o.note || '—'}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <h2 className="wk-subheading">Kardex salida interna · Excel</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Insumo</th>
                  {seesMoney && <th>Precio</th>}
                  <th>Corte a utilizar</th>
                  <th>Cantidad</th>
                  <th>Fecha de entrega</th>
                  <th>Responsable</th>
                </tr>
              </thead>
              <tbody>
                {kardex.slice(0, limit).map((k, i) => (
                  <tr key={i}>
                    <td>{k.item || '—'}</td>
                    {seesMoney && <td>{k.price ? money(k.price) : '—'}</td>}
                    <td>{k.cut || '—'}</td>
                    <td>{k.qty || '—'}</td>
                    <td>{date(k.date)}</td>
                    <td>{k.owner || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {kardex.length > limit && (
            <button className="wk-btn" onClick={() => setLimit(limit + 200)}>
              Mostrar más · {kardex.length - limit} restantes
            </button>
          )}
          <p className="wk-caption">Para registrar una salida nueva, búscala en Inventario de insumos.</p>
        </>
      )}
      {tab === 'deliveries' && (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Referencia</th>
                {seesMoney && <th>Precio</th>}
                <th>Remisión</th>
                <th>Fecha remisión</th>
                <th>Cantidad</th>
                <th>Fecha entrega</th>
                <th>Observaciones</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d, i) => (
                <tr key={i}>
                  <td>{d.ref}</td>
                  {seesMoney && <td>{d.price ? money(d.price) : '—'}</td>}
                  <td>{d.rem || '—'}</td>
                  <td>{date(d.remDate)}</td>
                  <td>{d.qty || '—'}</td>
                  <td>{date(d.date)}</td>
                  <td>{d.obs || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'bills' && (
        <>
          <div className="warehouse-legend">
            <span>Debe: {money(owed)}</span>
            <span>Cancelado: {money(paid)}</span>
            <span>{bills.length} remisiones en la lista</span>
          </div>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Fecha / remisión</th>
                  <th>Proveedor</th>
                  <th>Detalle</th>
                  <th>Valor</th>
                  <th>Estado</th>
                  <th>Responsable</th>
                  <th>Pagos</th>
                </tr>
              </thead>
              <tbody>
                {bills.map((b, i) => (
                  <tr key={i}>
                    <td>
                      {date(b.date)}
                      <small>N.º {b.rem}</small>
                    </td>
                    <td>
                      {b.supplier}
                      <small>{b.kind}</small>
                    </td>
                    <td>{b.detail || '—'}</td>
                    <td>{money(b.value)}</td>
                    <td>
                      <span className={`prod-tag ${b.status === 'CANCELADO' ? 'complete' : 'attention'}`}>
                        {b.status || '—'}
                      </span>
                    </td>
                    <td>{b.owner || '—'}</td>
                    <td>
                      {date(b.due)}
                      {b.paid && <small>{date(b.paid)}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wk-caption">Consulta de REMISIONES 2026. Esta pantalla no registra pagos.</p>
        </>
      )}
      {tab !== 'stock' && tab !== 'outs' && !(tab === 'deliveries' ? deliveries : bills).length && (
        <Empty title="Sin resultados">Cambia la búsqueda.</Empty>
      )}
    </>
  );
}

function SupplyOut({ p, cat, item, size, send, close }) {
  const left = supplyAvailable(p, cat.name, item, size),
    [qty, setQty] = useState(''),
    [cut, setCut] = useState(''),
    [owner, setOwner] = useState(''),
    [note, setNote] = useState('');
  const found =
    p.cuts.find((c) => cutNumber(c) === cut.trim() && c.source === 'excel') || p.cuts.find((c) => c.id === cut.trim());
  return (
    <form
      className="production-panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          send(
            'PROD_SUPPLY_OUT',
            {
              category: cat.name,
              ref: item.r,
              size,
              qty: Number(qty),
              cutId: found?.id,
              destination: found ? `Corte ${cutNumber(found)}${found.code ? ` · ${found.code}` : ''}` : cut,
              owner,
              note,
            },
            'Salida de insumo registrada.',
          )
        )
          close();
      }}
    >
      <h2>
        Salida de {cat.name} {item.r}
        {size && ` · talla ${size}`}
      </h2>
      <p>
        {left == null
          ? 'Este insumo no tiene cantidad numérica en el Excel. La salida se registra sin validar saldo.'
          : `Saldo disponible: ${left}.`}
      </p>
      <div className="wk-form-grid">
        <label>
          Cantidad
          <input
            required
            type="number"
            min="1"
            max={left ?? 1000000}
            step="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
        <label>
          Corte o destino
          <input
            required
            maxLength={200}
            placeholder="Número de corte"
            value={cut}
            onChange={(e) => setCut(e.target.value)}
          />
        </label>
        <label>
          Entregado a<input required maxLength={200} value={owner} onChange={(e) => setOwner(e.target.value)} />
        </label>
        <label>
          Nota
          <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <p className="wk-caption">
        {cut.trim()
          ? found
            ? `Se enlaza con el corte ${cutNumber(found)} · ${found.name || found.base}.`
            : 'No coincide con un número de corte. Se guarda como destino en texto.'
          : 'Escribe el número del corte para enlazar la salida.'}
      </p>
      <div className="production-actions">
        <button className="wk-btn primary" disabled={!qty || Number(qty) < 1 || (left != null && Number(qty) > left)}>
          Registrar salida
        </button>
        <button type="button" className="wk-btn" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

import React, { useState } from 'react';
import { Plus, Trash2, Zap } from 'lucide-react';
import { storeStaff } from './users.js';
import { warehousePeople } from './lonas.js';
import CatalogImport from './CatalogImport.jsx';
import { PageHead, Back, Empty } from './ui/work.jsx';
import { money } from './model.js';
import { PrintButton } from './OperationsDocuments.jsx';
import logo from './assets/ck-icon.png';
import {
  roundPrice,
  PRICE_STEP,
  findArticle,
  storeStock,
  parseCurve,
  saleTotals,
  sellable,
  storeNeeds,
} from './retailModel.js';

const when = (v) =>
  new Date(v).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short' });
const sumCurve = (q) => Object.values(q).reduce((a, b) => a + b, 0);
const storeName = (r, id) => r.stores.find((s) => s.id === id)?.name;
export default function Retail({ ops, send, go, section, id, user }) {
  const r = ops.retail,
    storeId = user.storeId,
    catalog = user.caps.includes('articles');
  if (section === 'articles') return <Articles r={r} send={send} canEdit={catalog} showCost={user.role !== 'store'} />;
  if (section === 'clients') return <Clients r={r} send={send} />;
  if (section === 'restock')
    return user.role === 'warehouse' ? (
      <RestockBodega r={r} send={send} />
    ) : user.role === 'store' ? (
      <RestockStore r={r} send={send} storeId={storeId} />
    ) : user.caps.includes('approveRestock') ? (
      <RestockApprove r={r} send={send} />
    ) : (
      <Empty title="Sin acceso">Este usuario no aprueba surtidos.</Empty>
    );
  if (section === 'stock') return <Stock r={r} send={send} storeId={storeId} />;
  if (section === 'remissions') {
    const doc = r.remissions.find((x) => x.id === id && x.storeId === storeId);
    return id ? (
      doc ? (
        <>
          <Back onClick={() => go('remissions')}>Volver a remisiones</Back>
          <PageHead title={`Remisión ${doc.id}`} description={`${storeName(r, doc.storeId)} · ${when(doc.at)}`}>
            <PrintButton document={<Ticket r={r} doc={doc} />}>Imprimir tirilla</PrintButton>
          </PageHead>
          <Ticket r={r} doc={doc} />
        </>
      ) : (
        <Empty title="Remisión no encontrada">Regresa al listado.</Empty>
      )
    ) : (
      <Remissions r={r} go={go} storeId={storeId} />
    );
  }
  return <Pos r={r} send={send} go={go} storeId={storeId} />;
}

function Pos({ r, send, go, storeId }) {
  const [list, setList] = useState('Mayorista 1'),
    [seller, setSeller] = useState(''),
    [client, setClient] = useState({ name: '', taxId: '', phone: '', address: '' }),
    [lines, setLines] = useState([]),
    [code, setCode] = useState(''),
    [mode, setMode] = useState('Sin descuento'),
    [amount, setAmount] = useState(''),
    [error, setError] = useState('');
  const rebate = mode === 'Rebaja en pesos' ? amount : '',
    pct = mode === 'Descuento en porcentaje' ? amount : '';
  const priced = lines.map((l) => ({ ...l, price: r.articles.find((a) => a.ref === l.ref)?.prices[list] || 0 })),
    totals = saleTotals(priced, Number(rebate) || 0, Number(pct) || 0);
  const add = (e) => {
    e.preventDefault();
    const a = findArticle(r, code);
    if (!a) {
      setError(`No existe un artículo con código o referencia «${code}».`);
      return;
    }
    setError('');
    setLines(
      lines.some((l) => l.ref === a.ref)
        ? lines.map((l) => (l.ref === a.ref ? { ...l, qty: l.qty + 1 } : l))
        : [...lines, { ref: a.ref, qty: 1, curve: '' }],
    );
    setCode('');
  };
  const edit = (ref, patch) => setLines(lines.map((l) => (l.ref === ref ? { ...l, ...patch } : l)));
  const pick = (e) => {
    const c = r.clients.find((x) => x.id === e.target.value);
    if (!c) return;
    setClient({
      name: c.name,
      taxId: c.taxId,
      phone: c.phone,
      address: [c.address, c.city].filter(Boolean).join(' · '),
    });
    if (c.list) setList(c.list);
  };
  const missing = priced.filter((l) => !l.price),
    ready =
      priced.length > 0 &&
      !missing.length &&
      seller.trim() &&
      totals.total >= 0 &&
      priced.every((l) => Number.isSafeInteger(l.qty) && l.qty > 0);
  const accept = () => {
    const before = r.remissions.length;
    if (
      send(
        'RETAIL_SALE',
        {
          sale: { storeId, list, seller, client, lines, rebate: Number(rebate) || 0, discountPct: Number(pct) || 0 },
        },
        'Remisión generada. El inventario del local se descontó.',
      )
    )
      go(
        `remissions/${storeId}-${String(r.remissions.filter((x) => x.storeId === storeId).length + 1).padStart(6, '0')}`,
      );
    else if (before === r.remissions.length) setError('No se pudo generar. Revisa cantidades, precios y descuentos.');
  };
  return (
    <>
      <PageHead
        title="Nueva remisión"
        description={`${storeName(r, storeId)}. Escribe el código o la referencia y la remisión carga el nombre, el precio de la lista y el inventario del local.`}
      />
      <section className="production-panel">
        <div className="wk-form-grid">
          <label>
            Lista de precios
            <select value={list} onChange={(e) => setList(e.target.value)}>
              {r.lists.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            Vendedor o cajero
            <input required maxLength={200} value={seller} onChange={(e) => setSeller(e.target.value)} />
          </label>
          {r.clients.length > 0 && (
            <label>
              Cliente guardado
              <select value="" onChange={pick}>
                <option value="">Elegir de Clientes…</option>
                {r.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="wk-form-grid">
          {[
            ['name', 'Cliente'],
            ['taxId', 'NIT / C.C.'],
            ['phone', 'Teléfono'],
            ['address', 'Dirección o ciudad'],
          ].map(([k, l]) => (
            <label key={k}>
              {l}
              <input
                maxLength={200}
                value={client[k]}
                onChange={(e) => setClient({ ...client, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <p className="wk-caption">
          Los datos del cliente son opcionales. Sin nombre, la tirilla dice «Cliente de mostrador». Un cliente guardado
          trae sus datos y su lista de precios.
        </p>
      </section>
      <section className="production-panel">
        <form className="pos-entry" onSubmit={add}>
          <label>
            Código o referencia
            <input
              autoFocus
              list="ck-articles"
              maxLength={40}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="23208 o F6248"
            />
          </label>
          <datalist id="ck-articles">
            {r.articles.filter(sellable).map((a) => (
              <option key={a.ref} value={a.ref}>
                {a.name}
              </option>
            ))}
          </datalist>
          <button className="wk-btn primary">
            <Plus size={17} />
            Agregar
          </button>
        </form>
        {error && (
          <p className="wk-error" role="alert">
            {error}
          </p>
        )}
        {priced.length ? (
          <div className="wk-table-wrap">
            <table className="wk-table pos-lines">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Inventario del local</th>
                  <th>Tallas (opcional)</th>
                  <th>Cantidad</th>
                  <th>Valor unitario</th>
                  <th>Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {priced.map((l) => {
                  const a = r.articles.find((x) => x.ref === l.ref),
                    left = storeStock(r, storeId, l.ref);
                  return (
                    <tr key={l.ref}>
                      <td>{a.code}</td>
                      <td>
                        <strong>{a.ref}</strong> {a.name}
                      </td>
                      <td className={left - l.qty < 0 ? 'shortage' : ''}>
                        {left}
                        {left - l.qty < 0 && <small>Queda en {left - l.qty}</small>}
                      </td>
                      <td>
                        <input
                          aria-label={`Tallas de ${l.ref}`}
                          placeholder="6-8=1xt 10-16=2xt"
                          maxLength={80}
                          value={l.curve}
                          onChange={(e) => {
                            const q = parseCurve(e.target.value);
                            edit(l.ref, { curve: e.target.value, ...(q ? { qty: sumCurve(q) } : {}) });
                          }}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Cantidad de ${l.ref}`}
                          type="number"
                          min="1"
                          max="100000"
                          step="1"
                          value={l.qty}
                          onChange={(e) => edit(l.ref, { qty: Number(e.target.value) })}
                        />
                      </td>
                      <td>{l.price ? money(l.price) : <span className="shortage">Sin precio en esta lista</span>}</td>
                      <td>
                        <strong>{money(l.qty * l.price)}</strong>
                      </td>
                      <td>
                        <button
                          className="wk-btn"
                          aria-label={`Quitar ${l.ref}`}
                          onClick={() => setLines(lines.filter((x) => x.ref !== l.ref))}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Sin prendas todavía">Agrega la primera con su código o referencia.</Empty>
        )}
      </section>
      <section className="production-panel pos-total">
        <div>
          <h2>Rebajas y descuento</h2>
          <div className="wk-form-grid">
            <label>
              Tipo
              <select
                value={mode}
                onChange={(e) => {
                  setMode(e.target.value);
                  setAmount('');
                }}
              >
                <option>Sin descuento</option>
                <option>Rebaja en pesos</option>
                <option>Descuento en porcentaje</option>
              </select>
            </label>
            {mode !== 'Sin descuento' && (
              <label>
                {mode === 'Rebaja en pesos' ? 'Valor de la rebaja · COP' : 'Porcentaje'}
                <input
                  type="number"
                  min="0"
                  max={mode === 'Rebaja en pesos' ? undefined : 100}
                  step={mode === 'Rebaja en pesos' ? 1 : 0.5}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
            )}
          </div>
          <p className="wk-caption">
            La rebaja en pesos y el porcentaje son opciones separadas: la remisión lleva una u otra. Quedan registradas
            con el nombre de quien hizo la remisión.
          </p>
        </div>
        <dl>
          <div>
            <dt>{totals.units} prendas · subtotal</dt>
            <dd>{money(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 && (
            <div>
              <dt>Descuento {pct}%</dt>
              <dd>− {money(totals.discount)}</dd>
            </div>
          )}
          {totals.rebate > 0 && (
            <div>
              <dt>Rebaja</dt>
              <dd>− {money(totals.rebate)}</dd>
            </div>
          )}
          <div className="grand">
            <dt>Total</dt>
            <dd>{money(Math.max(0, totals.total))}</dd>
          </div>
        </dl>
        <div className="production-actions">
          <p>
            {!priced.length
              ? 'Agrega prendas para continuar.'
              : missing.length
                ? `${missing.map((l) => l.ref).join(', ')} no tiene precio en la lista ${list}.`
                : !seller.trim()
                  ? 'Escribe quién atiende la venta.'
                  : totals.total < 0
                    ? 'El descuento supera el valor de la venta.'
                    : 'Al aceptar se genera la remisión y se descuenta el inventario del local. Durante las pruebas se puede vender sin existencias registradas.'}
          </p>
          <button className="wk-btn primary" disabled={!ready} onClick={accept}>
            Aceptar y generar remisión
          </button>
        </div>
      </section>
    </>
  );
}

export function Ticket({ r, doc }) {
  const store = r.stores.find((s) => s.id === doc.storeId);
  return (
    <article className="work-document tirilla">
      <header>
        <strong>CRAZY KIDS</strong>
        <span>{store?.place || store?.name}</span>
      </header>
      <h2>Remisión N.º {doc.id}</h2>
      <p>
        {when(doc.at)} · Atiende: {doc.seller}
      </p>
      <dl>
        <div>
          <dt>Cliente</dt>
          <dd>{doc.client.name || 'Cliente de mostrador'}</dd>
        </div>
        {doc.client.taxId && (
          <div>
            <dt>NIT / C.C.</dt>
            <dd>{doc.client.taxId}</dd>
          </div>
        )}
        {doc.client.phone && (
          <div>
            <dt>Teléfono</dt>
            <dd>{doc.client.phone}</dd>
          </div>
        )}
        {doc.client.address && (
          <div>
            <dt>Dirección</dt>
            <dd>{doc.client.address}</dd>
          </div>
        )}
      </dl>
      <table>
        <thead>
          <tr>
            <th aria-label="Prenda" />
            <th>Cant.</th>
            <th>Vr. und.</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((l) => (
            <React.Fragment key={l.ref}>
              <tr className="tirilla-item">
                <td colSpan="4">
                  <b>{l.ref}</b> {l.name}
                  {l.curve && <small>Tallas: {l.curve}</small>}
                </td>
              </tr>
              <tr className="tirilla-nums">
                <td />
                <td>{l.qty}</td>
                <td>{money(l.price)}</td>
                <td>{money(l.qty * l.price)}</td>
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <dl className="totals">
        <div>
          <dt>Prendas</dt>
          <dd>{doc.units}</dd>
        </div>
        <div>
          <dt>Subtotal</dt>
          <dd>{money(doc.subtotal)}</dd>
        </div>
        {doc.discount > 0 && (
          <div>
            <dt>Descuento {doc.discountPct}%</dt>
            <dd>− {money(doc.discount)}</dd>
          </div>
        )}
        {doc.rebate > 0 && (
          <div>
            <dt>Rebaja</dt>
            <dd>− {money(doc.rebate)}</dd>
          </div>
        )}
        <div className="grand">
          <dt>Total</dt>
          <dd>{money(doc.total)}</dd>
        </div>
      </dl>
      <footer>Remisión interna. No es factura de venta.</footer>
    </article>
  );
}
function Remissions({ r, go, storeId }) {
  const rows = r.remissions.filter((x) => x.storeId === storeId),
    total = rows.reduce((n, x) => n + x.total, 0);
  return (
    <>
      <PageHead
        title="Remisiones"
        description={`Las remisiones de ${storeName(r, storeId)}, de la más reciente a la más antigua.`}
      />
      {rows.length ? (
        <>
          <div className="warehouse-legend">
            <span>{rows.length} remisiones</span>
            <span>Total: {money(total)}</span>
          </div>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Remisión</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Lista</th>
                  <th>Prendas</th>
                  <th>Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice()
                  .reverse()
                  .map((x) => (
                    <tr key={x.id}>
                      <td>
                        <strong>{x.id}</strong>
                      </td>
                      <td>{when(x.at)}</td>
                      <td>{x.client.name || 'Cliente de mostrador'}</td>
                      <td>{x.list}</td>
                      <td>{x.units}</td>
                      <td>{money(x.total)}</td>
                      <td>
                        <button className="wk-btn" onClick={() => go(`remissions/${x.id}`)}>
                          Ver tirilla
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Empty title="Aún no hay remisiones">Genera la primera en Nueva remisión.</Empty>
      )}
    </>
  );
}

function Articles({ r, send, canEdit, showCost }) {
  const blank = { code: '', ref: '', name: '', cost: '', prices: {} },
    [v, setV] = useState(null),
    [round, setRound] = useState(true),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState('Con precio'),
    [listName, setListName] = useState('');
  const term = search.trim().toLowerCase(),
    rows = r.articles.filter(
      (a) =>
        (filter === 'Todos' || (filter === 'Con precio') === sellable(a)) &&
        (!term || `${a.code} ${a.ref} ${a.name}`.toLowerCase().includes(term)),
    ),
    shown = rows.slice(0, 60),
    unpriced = r.articles.filter((a) => !sellable(a)).length;
  const save = (e) => {
    e.preventDefault();
    if (
      send(
        'RETAIL_ARTICLE',
        {
          article: {
            ...v,
            cost: Number(v.cost) || 0,
            prices: Object.fromEntries(Object.entries(v.prices).map(([l, n]) => [l, Number(n) || 0])),
          },
        },
        'Artículo guardado.',
      )
    )
      setV(null);
  };
  return (
    <>
      <PageHead
        title="Artículos y precios"
        description={
          canEdit
            ? 'Crea artículos y fija el precio de cada lista. Los locales venden con estos precios.'
            : 'Los precios de venta de cada lista. Martha o Adiela crean los artículos y fijan los precios.'
        }
      >
        {canEdit && (
          <button className="wk-btn primary" onClick={() => setV(blank)}>
            <Plus size={17} />
            Crear artículo
          </button>
        )}
      </PageHead>
      {canEdit && <CatalogImport r={r} send={send} />}
      {canEdit && v && (
        <form className="production-panel" onSubmit={save}>
          <h2>{r.articles.some((a) => a.ref === v.ref.trim().toUpperCase()) ? 'Editar' : 'Crear'} artículo</h2>
          <div className="wk-form-grid">
            <label>
              Código
              <input maxLength={40} value={v.code} onChange={(e) => setV({ ...v, code: e.target.value })} />
            </label>
            <label>
              Referencia
              <input required maxLength={40} value={v.ref} onChange={(e) => setV({ ...v, ref: e.target.value })} />
            </label>
            <label>
              Nombre
              <input required maxLength={200} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
            </label>
            <label>
              Costo promedio · COP
              <input
                type="number"
                min="0"
                step="1"
                value={v.cost}
                onChange={(e) => setV({ ...v, cost: e.target.value })}
              />
            </label>
          </div>
          <h3>Precios de venta</h3>
          <div className="wk-form-grid">
            {r.lists.map((l) => (
              <label key={l}>
                {l}
                <input
                  type="number"
                  min="0"
                  max="100000000"
                  step="1"
                  value={v.prices[l] || ''}
                  onChange={(e) => setV({ ...v, prices: { ...v.prices, [l]: e.target.value } })}
                  onBlur={(e) =>
                    round &&
                    Number(e.target.value) > 0 &&
                    setV({ ...v, prices: { ...v.prices, [l]: String(roundPrice(Number(e.target.value))) } })
                  }
                />
              </label>
            ))}
          </div>
          <div className="round-row">
            <label className="packing-check">
              <input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} />
              Redondear de {PRICE_STEP.toLocaleString('es-CO')} en {PRICE_STEP.toLocaleString('es-CO')} al escribir cada
              precio
            </label>
            <button
              type="button"
              className="wk-btn"
              onClick={() =>
                setV({
                  ...v,
                  prices: Object.fromEntries(
                    Object.entries(v.prices).map(([l, n]) => [l, Number(n) > 0 ? String(roundPrice(Number(n))) : n]),
                  ),
                })
              }
            >
              Redondear todos de {PRICE_STEP.toLocaleString('es-CO')} en {PRICE_STEP.toLocaleString('es-CO')}
            </button>
            <span className="wk-caption">Ej.: 23.437 → 24.000. Después puedes cambiar el valor a mano.</span>
          </div>
          <p className="wk-caption">
            Deja en blanco las listas que no apliquen. Sin código, se usa la referencia. Los locales no ven el costo
            promedio.
          </p>
          <div className="production-actions">
            <button className="wk-btn primary">Guardar artículo</button>
            <button type="button" className="wk-btn" onClick={() => setV(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      <div className="wk-toolbar">
        <label>
          Buscar
          <input placeholder="Código, referencia o nombre" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label>
          Mostrar
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>Con precio</option>
            <option>Sin precio</option>
            <option>Todos</option>
          </select>
        </label>
        {canEdit && (
          <form
            className="pos-entry"
            onSubmit={(e) => {
              e.preventDefault();
              if (send('RETAIL_LIST', { name: listName }, 'Lista de precios creada.')) setListName('');
            }}
          >
            <label>
              Nueva lista para un cliente
              <input
                maxLength={60}
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                placeholder="Nombre del cliente o zona"
              />
            </label>
            <button className="wk-btn" disabled={!listName.trim()}>
              Crear lista
            </button>
          </form>
        )}
      </div>
      {shown.length ? (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Referencia y nombre</th>
                {showCost && <th>Costo promedio</th>}
                {r.lists.map((l) => (
                  <th key={l}>{l}</th>
                ))}
                {canEdit && <th />}
              </tr>
            </thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.ref}>
                  <td>
                    {a.photo && <img className="article-thumb" src={a.photo} alt="" />}
                    {a.code}
                  </td>
                  <td>
                    <strong>{a.ref}</strong>
                    <small>{a.name}</small>
                  </td>
                  {showCost && <td>{a.cost ? money(a.cost) : '—'}</td>}
                  {r.lists.map((l) => (
                    <td key={l}>{a.prices[l] ? money(a.prices[l]) : '—'}</td>
                  ))}
                  {canEdit && (
                    <td>
                      <button
                        className="wk-btn"
                        onClick={() =>
                          setV({ code: a.code, ref: a.ref, name: a.name, cost: a.cost || '', prices: { ...a.prices } })
                        }
                      >
                        {sellable(a) ? 'Editar' : 'Fijar precio'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Ningún artículo coincide">Cambia la búsqueda o el filtro.</Empty>
      )}
      <p className="wk-caption">
        {rows.length > shown.length && `Se muestran 60 de ${rows.length}. Usa el buscador para llegar a los demás. `}Los
        artículos con precio salen de las pantallas del 11 de noviembre: Lista 1 es Detal, Lista 2 es Mayorista 1 y
        Lista 3 es Mayorista 2. Hay {unpriced} referencias del Excel CORTES 2026 sin precio: un local no las puede
        vender hasta que Martha o Adiela lo fijen.
      </p>
    </>
  );
}

function Clients({ r, send }) {
  const blank = { name: '', legalName: '', taxId: '', phone: '', city: '', address: '', list: '' },
    [v, setV] = useState(null),
    [search, setSearch] = useState('');
  const term = search.trim().toLowerCase(),
    rows = r.clients.filter(
      (c) => !term || `${c.name} ${c.legalName} ${c.taxId} ${c.city}`.toLowerCase().includes(term),
    );
  const save = (e) => {
    e.preventDefault();
    if (send('RETAIL_CLIENT', { client: v }, 'Cliente guardado.')) setV(null);
  };
  return (
    <>
      <PageHead
        title="Clientes"
        description="Crea el cliente una vez. La orden de pedido y la remisión traen sus datos y su lista de precios."
      >
        <button className="wk-btn primary" onClick={() => setV(blank)}>
          <Plus size={17} />
          Crear cliente
        </button>
      </PageHead>
      {v && (
        <form className="production-panel" onSubmit={save}>
          <h2>{v.id ? 'Editar' : 'Crear'} cliente</h2>
          <div className="wk-form-grid">
            {[
              ['name', 'Nombre comercial *'],
              ['legalName', 'Razón social'],
              ['taxId', 'NIT / C.C.'],
              ['phone', 'Teléfono'],
              ['city', 'Ciudad'],
              ['address', 'Dirección'],
            ].map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  required={k === 'name'}
                  maxLength={200}
                  value={v[k]}
                  onChange={(e) => setV({ ...v, [k]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Lista de precios
              <select value={v.list} onChange={(e) => setV({ ...v, list: e.target.value })}>
                <option value="">Sin lista fija</option>
                {r.lists.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="wk-caption">
            El nombre comercial es el que ve Bodega. La razón social va en el documento. No se aceptan dos clientes con
            el mismo nombre o el mismo NIT.
          </p>
          <div className="production-actions">
            <button className="wk-btn primary">Guardar cliente</button>
            <button type="button" className="wk-btn" onClick={() => setV(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {r.clients.length ? (
        <>
          <div className="wk-toolbar">
            <label>
              Buscar
              <input placeholder="Nombre, NIT o ciudad" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
          </div>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>NIT / C.C.</th>
                  <th>Teléfono</th>
                  <th>Ciudad y dirección</th>
                  <th>Lista</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.name}</strong>
                      {c.legalName && <small>{c.legalName}</small>}
                    </td>
                    <td>{c.taxId || '—'}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{[c.city, c.address].filter(Boolean).join(' · ') || '—'}</td>
                    <td>{c.list || 'Sin lista fija'}</td>
                    <td>
                      <button className="wk-btn" onClick={() => setV({ ...c })}>
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Empty title="Aún no hay clientes">
          Crea el primero. La base de clientes anterior no se pudo exportar, así que se cargan a medida que compran.
        </Empty>
      )}
    </>
  );
}

function Stock({ r, send, storeId }) {
  const others = r.stores.filter((s) => s.id !== storeId),
    items = r.articles.filter((a) => sellable(a) || r.stores.some((s) => storeStock(r, s.id, a.ref) !== 0));
  const [m, setM] = useState({ type: 'Entrada', toStoreId: others[0].id, ref: items[0].ref, qty: '', note: '' });
  const left = storeStock(r, storeId, m.ref),
    valid = Number(m.qty) >= 1 && (m.type === 'Entrada' || Number(m.qty) <= left);
  return (
    <>
      <PageHead
        title="Inventario de locales"
        description={
          storeId
            ? `${storeName(r, storeId)} registra sus movimientos y consulta el saldo de los otros dos locales.`
            : 'Saldo de los tres locales. Cada local registra sus propios movimientos.'
        }
      />
      {storeId && (
        <form
          className="production-panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (send('RETAIL_MOVE', { move: { ...m, storeId, qty: Number(m.qty) } }, 'Movimiento registrado.'))
              setM({ ...m, qty: '', note: '' });
          }}
        >
          <h2>Registrar movimiento de este local</h2>
          <div className="wk-form-grid">
            <label>
              Tipo
              <select value={m.type} onChange={(e) => setM({ ...m, type: e.target.value })}>
                <option value="Entrada">Entrada por conteo o ajuste</option>
                <option value="Salida">Salida por ajuste</option>
                <option value="Traslado">Traslado a otro local</option>
              </select>
            </label>
            {m.type === 'Traslado' && (
              <label>
                Llega a
                <select value={m.toStoreId} onChange={(e) => setM({ ...m, toStoreId: e.target.value })}>
                  {others.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Artículo
              <select value={m.ref} onChange={(e) => setM({ ...m, ref: e.target.value })}>
                {items.map((a) => (
                  <option key={a.ref} value={a.ref}>
                    {a.ref} · {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cantidad
              <input
                required
                type="number"
                min="1"
                max="100000"
                step="1"
                value={m.qty}
                onChange={(e) => setM({ ...m, qty: e.target.value })}
              />
            </label>
            <label>
              Nota
              <input maxLength={200} value={m.note} onChange={(e) => setM({ ...m, note: e.target.value })} />
            </label>
          </div>
          <div className="production-actions">
            <p>
              {m.type === 'Entrada'
                ? 'La mercancía de Bodega entra por Surtido desde Bodega. Usa Entrada solo para cargar un conteo o corregir.'
                : `Hay ${left} en este local.${Number(m.qty) > left ? ' No alcanza para este movimiento.' : ''}`}
            </p>
            <button className="wk-btn primary" disabled={!valid}>
              Registrar {m.type.toLowerCase()}
            </button>
          </div>
        </form>
      )}
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Artículo</th>
              {r.stores.map((s) => (
                <th key={s.id}>
                  {s.name}
                  {s.id === storeId && ' · este local'}
                </th>
              ))}
              <th>Total locales</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => {
              const n = r.stores.map((s) => storeStock(r, s.id, a.ref));
              return (
                <tr key={a.ref}>
                  <td>
                    <strong>{a.ref}</strong>
                    <small>{a.name}</small>
                  </td>
                  {n.map((x, i) => (
                    <td key={i} className={x < 0 ? 'shortage' : ''}>
                      {x}
                    </td>
                  ))}
                  <td>
                    <strong>{n.reduce((p, q) => p + q, 0)}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="wk-caption">
        Guía de surtido: {r.base} prendas por color de cada referencia. Todos los locales empiezan en cero porque el
        inventario del programa anterior no era confiable. Un saldo negativo significa que se vendió sin haber
        registrado la entrada. El inventario es por referencia, sin talla ni color.
      </p>
      {r.moves.length > 0 && (
        <details className="wk-history">
          <summary>Movimientos · {r.moves.length}</summary>
          {r.moves
            .slice()
            .reverse()
            .map((x) => (
              <p key={x.id}>
                <time>{when(x.at)}</time>
                {x.type} de {x.qty} {x.ref} · {storeName(r, x.storeId)}
                {x.toStoreId && ` → ${storeName(r, x.toStoreId)}`}
                {x.note && ` · ${x.note}`}
              </p>
            ))}
        </details>
      )}
    </>
  );
}

const restockStatus = {
  'Por aprobar': 'Por aprobar · administración de locales',
  Pedido: 'Aprobado · Bodega lo prepara',
  Despachado: 'Despachado · falta recibir',
  Recibido: 'Recibido',
  Devuelto: 'Devuelto al local',
};
const Urgent = ({ x }) =>
  x.urgent ? (
    <b className="badge-urgent">
      <Zap size={14} />
      Despacho inmediato
    </b>
  ) : null;
const people = (x) =>
  [
    x.requestedBy && `Pidió ${x.requestedBy}`,
    x.approvedBy && `aprobó ${x.approvedBy}`,
    x.shippedBy && `sacó ${x.shippedBy}`,
    x.lonas && `${x.lonas} ${x.lonas === 1 ? 'lona' : 'lonas'}`,
    x.receivedBy && `recibió ${x.receivedBy}`,
  ]
    .filter(Boolean)
    .join(' · ');
// Documento de entrega de surtido: no existía. Bodega lo imprime y el local lo firma al recibir.
export function RestockDocument({ r, x }) {
  const store = r.stores.find((s) => s.id === x.storeId),
    sent = ['Despachado', 'Recibido'].includes(x.status);
  return (
    <article className="work-document">
      <header>
        <img src={logo} alt="Crazy Kids" />
        <div>
          <h2>Entrega de surtido</h2>
          <strong>N.º {x.id}</strong>
          <span>{when(x.shippedAt || x.at)}</span>
          {x.urgent && <b className="doc-urgent">Despacho inmediato</b>}
        </div>
      </header>
      <dl className="doc-client">
        <div>
          <dt>Sale de</dt>
          <dd>Bodega</dd>
        </div>
        <div>
          <dt>Llega a</dt>
          <dd>{store?.name}</dd>
        </div>
        <div>
          <dt>Lugar</dt>
          <dd>{store?.place}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>{restockStatus[x.status]}</dd>
        </div>
        <div>
          <dt>Pidió</dt>
          <dd>{x.requestedBy || '—'}</dd>
        </div>
        <div>
          <dt>Aprobó</dt>
          <dd>{x.approvedBy || '—'}</dd>
        </div>
        <div>
          <dt>Saca en Bodega</dt>
          <dd>{x.shippedBy || '—'}</dd>
        </div>
        <div>
          <dt>Lonas</dt>
          <dd>{x.lonas || '—'}</dd>
        </div>
      </dl>
      <table>
        <thead>
          <tr>
            <th>Referencia</th>
            <th>Descripción</th>
            <th>Colores · tallas</th>
            <th>Pedidas</th>
            <th>{sent ? 'Despachadas' : 'Por despachar'}</th>
            <th>Recibidas</th>
          </tr>
        </thead>
        <tbody>
          {x.lines.map((l) => (
            <tr key={l.ref}>
              <td>{l.ref}</td>
              <td>
                {l.name}
                {l.missing && <small>Faltó: {l.missing}</small>}
              </td>
              <td>
                {l.colors || '—'}
                {l.curve && <small>Tallas: {l.curve}</small>}
              </td>
              <td>{l.qty}</td>
              <td>{sent ? l.sent : ''}</td>
              <td>{l.received ?? ''}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan="3">Total</th>
            <td>{x.lines.reduce((n, l) => n + l.qty, 0)}</td>
            <td>{sent ? x.lines.reduce((n, l) => n + l.sent, 0) : ''}</td>
            <td>{x.status === 'Recibido' ? x.lines.reduce((n, l) => n + (l.received ?? l.sent), 0) : ''}</td>
          </tr>
        </tfoot>
      </table>
      {x.note && (
        <p>
          <strong>Nota del local:</strong> {x.note}
        </p>
      )}
      {x.receiveNote && (
        <p>
          <strong>Al recibir:</strong> {x.receiveNote}
        </p>
      )}
      <div className="doc-signatures">
        <p>
          Entrega · Bodega
          <br />
          <span>________________________________</span>
        </p>
        <p>
          Recibe · {store?.name}
          <br />
          <span>________________________________</span>
        </p>
      </div>
      <footer>
        Documento interno de COLOSO. Sin precios. El inventario del local cambia con lo que el local cuenta al recibir.
      </footer>
    </article>
  );
}
function RestockLines({ x }) {
  const sent = ['Despachado', 'Recibido'].includes(x.status),
    got = x.status === 'Recibido';
  return (
    <div className="wk-table-wrap">
      <table className="wk-table">
        <thead>
          <tr>
            <th>Referencia</th>
            <th>Colores</th>
            <th>Tallas</th>
            <th>Pedidas</th>
            {sent && <th>Despachadas</th>}
            {got && <th>Recibidas</th>}
          </tr>
        </thead>
        <tbody>
          {x.lines.map((l) => (
            <tr key={l.ref}>
              <td>
                <strong>{l.ref}</strong>
                <small>{l.name}</small>
                {l.missing && <small className="shortage">Faltó: {l.missing}</small>}
              </td>
              <td>{l.colors || '—'}</td>
              <td>{l.curve || '—'}</td>
              <td>{l.qty}</td>
              {sent && <td className={l.sent < l.qty ? 'shortage' : ''}>{l.sent}</td>}
              {got && <td className={(l.received ?? l.sent) !== l.sent ? 'shortage' : ''}>{l.received ?? l.sent}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function RestockStore({ r, send, storeId }) {
  const needs = storeNeeds(r, storeId),
    items = r.articles.filter(sellable),
    mine = r.restocks
      .filter((x) => x.storeId === storeId)
      .slice()
      .reverse();
  const suggested = () => Object.fromEntries(needs.map((l) => [l.ref, { qty: String(l.qty), colors: '', curve: '' }])),
    [draft, setDraft] = useState(suggested),
    [note, setNote] = useState(''),
    [by, setBy] = useState(''),
    [urgent, setUrgent] = useState(false);
  const set = (ref, patch) =>
    setDraft({ ...draft, [ref]: { qty: '', colors: '', curve: '', ...draft[ref], ...patch } });
  const curveOf = (t) => {
    const q = t?.trim() ? parseCurve(t) : null;
    return q ? sumCurve(q) : null;
  };
  const lines = items
    .map((a) => ({
      ref: a.ref,
      qty: Number(draft[a.ref]?.qty) || 0,
      colors: draft[a.ref]?.colors || '',
      curve: (draft[a.ref]?.curve || '').trim(),
    }))
    .filter((l) => l.qty > 0);
  const badCurve = lines.filter((l) => l.curve && curveOf(l.curve) !== l.qty),
    valid =
      !!by && lines.length > 0 && !badCurve.length && lines.every((l) => Number.isSafeInteger(l.qty) && l.qty <= 1000);
  return (
    <>
      <PageHead
        title="Surtido desde Bodega"
        description={`${storeName(r, storeId)} pide aquí lo que necesita, sin escribir por WhatsApp. La administración de locales lo aprueba y Bodega lo despacha con un documento que el local firma.`}
      />
      <section className="production-panel">
        <h2>Pedido de surtido</h2>
        <div className="wk-form-grid">
          <label>
            Quién pide
            <select value={by} onChange={(e) => setBy(e.target.value)}>
              <option value="">Elige tu nombre…</option>
              {storeStaff.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="sales-urgent">
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
            <span>
              <strong>
                <Zap size={16} />
                Despacho inmediato
              </strong>
              <small>Bodega lo prepara primero.</small>
            </span>
          </label>
        </div>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Referencia</th>
                <th>Hay en el local</th>
                <th>Pedidas o en camino</th>
                <th>Colores (opcional)</th>
                <th>Tallas (opcional)</th>
                <th>Cantidad a pedir</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => {
                const stock = storeStock(r, storeId, a.ref),
                  need = needs.find((l) => l.ref === a.ref),
                  coming = r.restocks
                    .filter((x) => x.storeId === storeId && !['Recibido', 'Devuelto'].includes(x.status))
                    .flatMap((x) => x.lines)
                    .filter((l) => l.ref === a.ref)
                    .reduce((n, l) => n + (l.sent || l.qty), 0),
                  c = draft[a.ref]?.curve;
                return (
                  <tr key={a.ref}>
                    <td>
                      <strong>{a.ref}</strong>
                      <small>{a.name}</small>
                    </td>
                    <td className={stock < 0 ? 'shortage' : ''}>{stock}</td>
                    <td>{coming}</td>
                    <td>
                      <input
                        aria-label={`Colores de ${a.ref}`}
                        maxLength={200}
                        placeholder="azul, negro"
                        value={draft[a.ref]?.colors || ''}
                        onChange={(e) => set(a.ref, { colors: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`Tallas de ${a.ref}`}
                        maxLength={80}
                        placeholder="4-8=1 10-16=1"
                        value={c || ''}
                        onChange={(e) => {
                          const n = curveOf(e.target.value);
                          set(a.ref, { curve: e.target.value, ...(n ? { qty: String(n) } : {}) });
                        }}
                      />
                      {c?.trim() && curveOf(c) == null && <small className="shortage">No se entiende</small>}
                    </td>
                    <td>
                      <input
                        aria-label={`Pedir ${a.ref}`}
                        type="number"
                        min="0"
                        max="1000"
                        step="1"
                        value={draft[a.ref]?.qty || ''}
                        placeholder={need ? String(need.qty) : '0'}
                        onChange={(e) => set(a.ref, { qty: e.target.value })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="wk-form-grid">
          <label>
            Nota para Bodega
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
        <div className="production-actions">
          <p>
            {!by
              ? 'Elige quién pide el surtido.'
              : badCurve.length
                ? `Las tallas de ${badCurve.map((l) => l.ref).join(', ')} no suman la cantidad.`
                : valid
                  ? `${lines.reduce((n, l) => n + l.qty, 0)} prendas en ${lines.length} referencias. Pasa a aprobación.`
                  : 'Escribe la cantidad de al menos una referencia.'}
          </p>
          <button
            className="wk-btn primary"
            disabled={!valid}
            onClick={() => {
              if (
                send(
                  'RETAIL_RESTOCK_REQUEST',
                  { storeId, note, lines, requestedBy: by, urgent },
                  'Pedido de surtido enviado a aprobación.',
                )
              ) {
                setDraft({});
                setNote('');
                setUrgent(false);
              }
            }}
          >
            Pedir surtido
          </button>
        </div>
        <p className="wk-caption">
          Guía de surtido: {r.base} prendas por color de cada referencia. No es una regla fija: la cantidad sugerida
          completa {r.base} por referencia y el local la ajusta. Las tallas son opcionales: orientan a Bodega y el
          inventario del local sigue por referencia.
        </p>
      </section>
      {mine.map((x) => (
        <RestockCard key={x.id} r={r} x={x}>
          {x.status === 'Devuelto' && (
            <p className="wk-error">
              Devuelto por {x.rejectedBy}: {x.rejectReason}
            </p>
          )}
          {x.status === 'Despachado' && <ReceiveForm x={x} send={send} />}
        </RestockCard>
      ))}
    </>
  );
}
function RestockCard({ r, x, children }) {
  return (
    <section className="production-panel">
      <div className="wk-section-head">
        <h2>
          {x.id} · {storeName(r, x.storeId)} · {restockStatus[x.status]}
        </h2>
        <Urgent x={x} />
        <PrintButton document={<RestockDocument r={r} x={x} />}>Imprimir entrega</PrintButton>
      </div>
      <p className="wk-caption">
        {when(x.at)}
        {people(x) && ` · ${people(x)}`}
      </p>
      <RestockLines x={x} />
      {x.note && <p>Nota del local: {x.note}</p>}
      {children}
    </section>
  );
}
// El local cuenta lo que llegó. Si no coincide con lo despachado, deja una nota.
function ReceiveForm({ x, send }) {
  const [got, setGot] = useState(Object.fromEntries(x.lines.map((l) => [l.ref, String(l.sent)]))),
    [by, setBy] = useState(''),
    [note, setNote] = useState('');
  const counted = Object.fromEntries(x.lines.map((l) => [l.ref, Number(got[l.ref])])),
    ok = x.lines.every((l) => Number.isSafeInteger(counted[l.ref]) && counted[l.ref] >= 0 && counted[l.ref] <= 1000),
    diff = x.lines.filter((l) => counted[l.ref] !== l.sent);
  return (
    <div className="receive-form">
      <h3>Contar al recibir</h3>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Referencia</th>
              <th>Despachó Bodega</th>
              <th>Llegaron</th>
            </tr>
          </thead>
          <tbody>
            {x.lines
              .filter((l) => l.sent > 0 || l.qty > 0)
              .map((l) => (
                <tr key={l.ref}>
                  <td>
                    <strong>{l.ref}</strong>
                  </td>
                  <td>{l.sent}</td>
                  <td>
                    <input
                      aria-label={`Recibidas ${l.ref}`}
                      type="number"
                      min="0"
                      max="1000"
                      step="1"
                      value={got[l.ref]}
                      onChange={(e) => setGot({ ...got, [l.ref]: e.target.value })}
                      className={Number(got[l.ref]) !== l.sent ? 'shortage' : ''}
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div className="wk-form-grid">
        <label>
          Quién recibe
          <select value={by} onChange={(e) => setBy(e.target.value)}>
            <option value="">Elige tu nombre…</option>
            {storeStaff.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {diff.length > 0 && (
          <label>
            Qué pasó con la diferencia *
            <input
              maxLength={200}
              value={note}
              placeholder="Ej. llegó una prenda menos de S6015"
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="production-actions">
        <p>
          {diff.length
            ? `${diff.length} ${diff.length === 1 ? 'referencia no coincide' : 'referencias no coinciden'} con lo despachado. Entra al inventario lo contado.`
            : 'Todo coincide con lo despachado.'}
        </p>
        <button
          className="wk-btn primary"
          disabled={!ok || !by || (diff.length > 0 && !note.trim())}
          onClick={() =>
            send(
              'RETAIL_RESTOCK_RECEIVE',
              { id: x.id, received: counted, by, note },
              'Surtido recibido. El inventario del local se actualizó con lo contado.',
            )
          }
        >
          Recibir en el local
        </button>
      </div>
    </div>
  );
}
// Aprobación: Johana, Erika, Adiela y Nana revisan lo que pide cada local antes de que llegue a Bodega.
function RestockApprove({ r, send }) {
  const open = r.restocks
      .filter((x) => x.status === 'Por aprobar')
      .sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)),
    rest = r.restocks
      .filter((x) => x.status !== 'Por aprobar')
      .slice()
      .reverse()
      .slice(0, 12),
    [reason, setReason] = useState({});
  return (
    <>
      <PageHead
        title="Surtidos por aprobar"
        description="Lo que piden los locales pasa por aquí antes de llegar a Bodega. Aprueba o devuelve con el motivo."
      />
      {open.length ? (
        open.map((x) => (
          <RestockCard key={x.id} r={r} x={x}>
            <div className="production-actions">
              <label>
                Motivo para devolver
                <input
                  maxLength={200}
                  value={reason[x.id] || ''}
                  placeholder="Ej. ya hay en el otro local"
                  onChange={(e) => setReason({ ...reason, [x.id]: e.target.value })}
                />
              </label>
              <button
                className="wk-btn"
                disabled={!reason[x.id]?.trim()}
                onClick={() =>
                  send('RETAIL_RESTOCK_REJECT', { id: x.id, reason: reason[x.id] }, 'Surtido devuelto al local.')
                }
              >
                Devolver al local
              </button>
              <button
                className="wk-btn primary"
                onClick={() => send('RETAIL_RESTOCK_APPROVE', { id: x.id }, 'Surtido aprobado. Ya aparece en Bodega.')}
              >
                Aprobar para Bodega
              </button>
            </div>
          </RestockCard>
        ))
      ) : (
        <Empty title="Nada por aprobar">Cuando un local pida surtido, aparece aquí.</Empty>
      )}
      {rest.length > 0 && (
        <section className="production-panel">
          <h2>Últimos surtidos</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Surtido</th>
                  <th>Local</th>
                  <th>Personas</th>
                  <th>Prendas</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <strong>{x.id}</strong>
                      <Urgent x={x} />
                    </td>
                    <td>{storeName(r, x.storeId)}</td>
                    <td>
                      <small>{people(x)}</small>
                    </td>
                    <td>
                      {x.lines.reduce(
                        (n, l) => n + (x.status === 'Recibido' ? (l.received ?? l.sent) : l.sent || l.qty),
                        0,
                      )}
                    </td>
                    <td>{restockStatus[x.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
function ShipForm({ x, r, send }) {
  const [sent, setSent] = useState(Object.fromEntries(x.lines.map((l) => [l.ref, l.qty]))),
    [missing, setMissing] = useState({}),
    [by, setBy] = useState(''),
    [lonas, setLonas] = useState(1);
  const total = Object.values(sent).reduce((a, b) => a + (Number(b) || 0), 0),
    short = x.lines.filter((l) => Number(sent[l.ref]) < l.qty);
  const valid =
    total > 0 &&
    x.lines.every(
      (l) => Number.isSafeInteger(Number(sent[l.ref])) && Number(sent[l.ref]) >= 0 && Number(sent[l.ref]) <= l.qty,
    ) &&
    short.every((l) => missing[l.ref]?.trim()) &&
    !!by &&
    Number.isSafeInteger(Number(lonas)) &&
    lonas >= 1 &&
    lonas <= 999;
  return (
    <RestockCard r={r} x={x}>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Referencia</th>
              <th>Colores · tallas</th>
              <th>Pide el local</th>
              <th>Despacha Bodega</th>
              <th>Qué faltó y por qué</th>
            </tr>
          </thead>
          <tbody>
            {x.lines.map((l) => {
              const lack = Number(sent[l.ref]) < l.qty;
              return (
                <tr key={l.ref}>
                  <td>
                    <strong>{l.ref}</strong>
                    <small>{l.name}</small>
                  </td>
                  <td>
                    {l.colors || '—'}
                    {l.curve && <small>Tallas: {l.curve}</small>}
                  </td>
                  <td>{l.qty}</td>
                  <td>
                    <input
                      aria-label={`Despachar ${l.ref}`}
                      type="number"
                      min="0"
                      max={l.qty}
                      step="1"
                      value={sent[l.ref]}
                      onChange={(e) => setSent({ ...sent, [l.ref]: e.target.value })}
                    />
                  </td>
                  <td>
                    {lack ? (
                      <input
                        aria-label={`Qué faltó de ${l.ref}`}
                        maxLength={200}
                        value={missing[l.ref] || ''}
                        placeholder={`Faltan ${l.qty - Number(sent[l.ref] || 0)}: motivo`}
                        onChange={(e) => setMissing({ ...missing, [l.ref]: e.target.value })}
                      />
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="wk-form-grid">
        <label>
          Quién saca las referencias
          <select value={by} onChange={(e) => setBy(e.target.value)}>
            <option value="">Elige…</option>
            {warehousePeople.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Lonas
          <input
            type="number"
            min="1"
            max="999"
            step="1"
            value={lonas}
            onChange={(e) => setLonas(Number(e.target.value))}
          />
          <small>Salen del inventario de insumos.</small>
        </label>
      </div>
      <div className="production-actions">
        <p>
          {!by
            ? 'Elige quién saca las referencias.'
            : short.some((l) => !missing[l.ref]?.trim())
              ? 'Escribe qué faltó en cada referencia incompleta.'
              : valid
                ? `${total} prendas para ${storeName(r, x.storeId)} en ${lonas} ${lonas === 1 ? 'lona' : 'lonas'}.`
                : 'Despacha entre 0 y lo pedido en cada referencia, y al menos una prenda.'}
        </p>
        <button
          className="wk-btn primary"
          disabled={!valid}
          onClick={() =>
            send(
              'RETAIL_RESTOCK_SHIP',
              {
                id: x.id,
                by,
                lonas,
                missing,
                sent: Object.fromEntries(Object.entries(sent).map(([k, n]) => [k, Number(n)])),
              },
              'Surtido despachado. El local debe contarlo al recibir.',
            )
          }
        >
          Despachar al local
        </button>
      </div>
    </RestockCard>
  );
}
function RestockBodega({ r, send }) {
  const open = r.restocks.filter((x) => x.status === 'Pedido').sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)),
    waiting = r.restocks.filter((x) => x.status === 'Por aprobar').length,
    rest = r.restocks
      .filter((x) => ['Despachado', 'Recibido'].includes(x.status))
      .slice()
      .reverse();
  return (
    <>
      <PageHead
        title="Surtido de locales"
        description="Lo que cada local pidió y la administración de locales aprobó. Despacho inmediato primero."
      />
      {waiting > 0 && (
        <p className="wk-caption">
          {waiting} {waiting === 1 ? 'pedido espera' : 'pedidos esperan'} aprobación de la administración de locales.
        </p>
      )}
      {open.length ? (
        open.map((x) => <ShipForm key={x.id} x={x} r={r} send={send} />)
      ) : (
        <Empty title="No hay surtidos aprobados por despachar">
          Cuando la administración de locales apruebe un pedido, aparece aquí con sus referencias y cantidades.
        </Empty>
      )}
      {rest.length > 0 && (
        <section className="production-panel">
          <h2>Despachados</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Surtido</th>
                  <th>Local</th>
                  <th>Personas</th>
                  <th>Prendas</th>
                  <th>Estado</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rest.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <strong>{x.id}</strong>
                    </td>
                    <td>{storeName(r, x.storeId)}</td>
                    <td>
                      <small>{people(x)}</small>
                    </td>
                    <td>{x.lines.reduce((n, l) => n + l.sent, 0)}</td>
                    <td>{restockStatus[x.status]}</td>
                    <td>
                      <PrintButton document={<RestockDocument r={r} x={x} />}>Imprimir entrega</PrintButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <p className="wk-caption">
        Imprime la entrega para que el local la firme al recibir. Las lonas se descuentan de insumos. El despacho
        todavía no descuenta el inventario de Bodega: queda para cuando el inventario simplificado por referencia esté
        construido.
      </p>
    </>
  );
}

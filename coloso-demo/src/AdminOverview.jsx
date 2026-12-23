import React, { useState } from 'react';
import { PageHead } from './ui/work.jsx';
import { money } from './model.js';
import { sum, reserved, orderUnits, orderTotal, catalog, paymentState } from './operationsModel.js';
import { ClientPayments } from './OrderExtras.jsx';
import {
  realData,
  boardStations,
  cutStations,
  cutTitle,
  payable,
  assignmentAmount,
  assignmentStatus,
  supplyAvailable,
  payStatus,
  paidAmount,
} from './productionModel.js';
import { fmt } from './ProductionStations.jsx';
import Odometer from './ui/Odometer.jsx';
import CostSheet from './CostSheet.jsx';
import { SatelliteStats, CarteraHeat, BasePrices } from './AdminStats.jsx';
import { conServidor } from './servidor/modo.js';
import CuentasPanel from './servidor/CuentasPanel.jsx';

const Tile = ({ label, value, note }) => (
  <div className="adm-tile">
    <small>{label}</small>
    <strong>
      <Odometer value={value} />
    </strong>
    {note && <span>{note}</span>}
  </div>
);
const Source = ({ children }) => (
  <p className="wk-caption">
    Se alimenta de: {children}. Esta área solo consulta; los movimientos los registra cada área.
  </p>
);
export default function AdminOverview({ ops, section, go, send, user }) {
  const p = ops.production,
    cuts = p.cuts.filter((c) => !c.companion),
    outs = p.supplyOuts || [];
  const assigns = p.cuts.flatMap((c) => c.assignments.map((a) => ({ c, a }))),
    provider = (a) => p.providers.find((x) => x.id === a.providerId)?.name || '—';
  const billed = assigns.filter((x) => x.a.bill),
    ready = assigns.filter((x) => !x.a.bill && payable(x.a)),
    held = assigns.filter((x) => !x.a.bill && x.a.outputs.length && !payable(x.a)),
    amount = (l) => l.reduce((n, x) => n + assignmentAmount(x.a), 0);
  const noRate = assigns.filter((x) => !x.a.outputs.length && x.a.stage !== 'En bodega').length;
  const outsValue = outs.reduce((n, o) => n + o.qty * (o.price || 0), 0),
    owed = realData.bills.filter((b) => b.status === 'DEBE'),
    paid = realData.bills.filter((b) => b.status === 'CANCELADO'),
    total = (l) => l.reduce((n, b) => n + b.value, 0);
  const stations = Object.fromEntries(boardStations.map(([k]) => [k, { cuts: 0, units: 0 }]));
  for (const c of cuts)
    for (const k of cutStations(c)) {
      stations[k].cuts++;
      stations[k].units += sum(c.quantities);
    }
  const refs = Object.keys(ops.stock)
    .map((ref) => {
      const shelf = sum(ops.stock[ref]),
        held = Object.keys(ops.stock[ref]).reduce((n, s) => n + reserved(ops, ref, s), 0);
      return {
        ref,
        name: catalog.find((x) => x.ref === ref)?.name || 'Recibida de producción',
        shelf,
        held,
        free: shelf - held,
      };
    })
    .filter((r) => r.shelf || r.held);
  const byStatus = {};
  for (const o of ops.orders)
    ((byStatus[o.status] ??= { n: 0, units: 0, value: 0 }),
      byStatus[o.status].n++,
      (byStatus[o.status].units += orderUnits(o)),
      (byStatus[o.status].value += orderTotal(o)));
  const stitches = cuts.reduce(
    (n, c) => n + (c.pre?.bordado?.logs || []).reduce((m, l) => m + l.qty * (l.stitches || 0), 0),
    0,
  );
  const costRows = cuts
    .map((c) => {
      const sewing = c.assignments.reduce((n, a) => n + assignmentAmount(a), 0),
        supplies = outs.filter((o) => o.cutId === c.id).reduce((n, o) => n + o.qty * (o.price || 0), 0),
        units = sum(c.quantities);
      return { c, sewing, supplies, units, total: sewing + supplies };
    })
    .filter((r) => r.total > 0);
  if (section === 'maquila-costs')
    return (
      <>
        <PageHead
          title="Costos de maquila"
          description="Para las prendas que llegan hechas de una maquila externa: el valor que se le paga por prenda más lo que pone Crazy Kids, con la ganancia y el precio de lista."
        />
        <CostSheet key="maquila" ops={ops} send={send} canEdit={!!user?.caps?.includes('articles')} kind="maquila" />
        <Source>Artículos y precios (referencias y listas) y lo que Martha escribe en esta ficha</Source>
      </>
    );
  if (section === 'costs')
    return (
      <>
        <PageHead
          title="Costos"
          description="La ficha de costo por prenda con ganancia y precio redondeado, y lo que ya cuesta cada corte con lo que registran Producción y Bodega."
        />
        <CostSheet ops={ops} send={send} canEdit={!!user?.caps?.includes('articles')} />
        <BasePrices ops={ops} send={send} canEdit={!!user?.caps?.includes('articles')} />
        <div className="adm-tiles">
          <Tile
            label="Confección · cuentas preparadas"
            value={money(amount(billed))}
            note={`${billed.length} cuentas`}
          />
          <Tile
            label="Confección · listas para preparar"
            value={money(amount(ready))}
            note={`${ready.length} asignaciones`}
          />
          <Tile
            label="Confección · por recibir o corregir"
            value={money(amount(held))}
            note={`${held.length} asignaciones`}
          />
          <Tile
            label="Insumos entregados a cortes"
            value={money(outsValue)}
            note={`${outs.length} salidas registradas aquí`}
          />
        </div>
        <section className="production-panel">
          <h2>Costo por corte</h2>
          {costRows.length ? (
            <div className="wk-table-wrap">
              <table className="wk-table">
                <thead>
                  <tr>
                    <th>Corte</th>
                    <th>Prendas</th>
                    <th>Confección</th>
                    <th>Insumos</th>
                    <th>Total registrado</th>
                    <th>Por prenda</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {costRows.map((r) => (
                    <tr key={r.c.id}>
                      <td>
                        <strong>{cutTitle(r.c)}</strong>
                        <small>{r.c.name || r.c.base}</small>
                      </td>
                      <td>{r.units}</td>
                      <td>{money(r.sewing)}</td>
                      <td>{money(r.supplies)}</td>
                      <td>
                        <strong>{money(r.total)}</strong>
                      </td>
                      <td>{money(Math.round(r.total / r.units))}</td>
                      <td>
                        <button className="wk-btn" onClick={() => go(`cut/${r.c.id}`)}>
                          Ver corte
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Aún no hay cortes con tarifa de confección o salidas de insumos registradas.</p>
          )}
          <p className="wk-caption">
            Costo parcial: suma confección del satélite e insumos entregados. Falta definir cómo entran tela, bordado,
            estampado y tintorería.
          </p>
        </section>
        <section className="production-panel">
          <h2>Lo que aún no tiene costo</h2>
          <dl className="production-provider-data">
            <div>
              <dt>Asignaciones sin tarifa definida</dt>
              <dd>{noRate}</dd>
            </div>
            <div>
              <dt>Bordado · puntadas reportadas</dt>
              <dd>{stitches.toLocaleString('es-CO')}</dd>
            </div>
            <div>
              <dt>Valor por puntada</dt>
              <dd>Por definir</dd>
            </div>
          </dl>
          <p className="wk-caption">
            La tarifa del satélite se fija al definir referencias finales. El bordado es un costo interno; se calculará
            cuando exista el valor por puntada.
          </p>
        </section>
        <Source>
          Satélites (tarifas y cuentas), Terminación (referencias finales), Bodega (recepción y correcciones) e Insumos
          (salidas por corte)
        </Source>
      </>
    );
  if (section === 'stock')
    return (
      <>
        <PageHead
          title="Inventarios"
          description="Prendas terminadas, producción en proceso e insumos, en una sola consulta."
        />
        <section className="production-panel">
          <h2>Prendas terminadas</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Referencia</th>
                  <th>En estantería</th>
                  <th>Reservado por Ventas</th>
                  <th>Disponible</th>
                </tr>
              </thead>
              <tbody>
                {refs.map((r) => (
                  <tr key={r.ref}>
                    <td>
                      <strong>{r.ref}</strong>
                      <small>{r.name}</small>
                    </td>
                    <td>{r.shelf}</td>
                    <td>{r.held}</td>
                    <td>
                      <strong>{r.free}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="production-panel">
          <h2>Producción en proceso</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Estación</th>
                  <th>Cortes</th>
                  <th>Prendas</th>
                </tr>
              </thead>
              <tbody>
                {boardStations.map(([k, l]) => (
                  <tr key={k}>
                    <td>
                      <strong>{l}</strong>
                    </td>
                    <td>{stations[k].cuts}</td>
                    <td>{stations[k].units.toLocaleString('es-CO')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wk-caption">Un corte repartido entre satélites cuenta en cada estación donde tiene prendas.</p>
        </section>
        <section className="production-panel">
          <h2>Insumos</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Referencias</th>
                  <th>Unidades con saldo numérico</th>
                  <th>Valor con precio registrado</th>
                </tr>
              </thead>
              <tbody>
                {realData.supplies.map((cat) => {
                  const left = cat.items.map((i) =>
                    cat.bySize
                      ? Object.keys(i.sizes).reduce((n, s) => n + supplyAvailable(p, cat.name, i, s), 0)
                      : supplyAvailable(p, cat.name, i) || 0,
                  );
                  return (
                    <tr key={cat.name}>
                      <td>
                        <strong>{cat.name}</strong>
                      </td>
                      <td>{cat.items.length}</td>
                      <td>{left.reduce((a, b) => a + b, 0).toLocaleString('es-CO')}</td>
                      <td>{money(cat.items.reduce((n, i, x) => n + (i.p || 0) * left[x], 0))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <Source>
          Bodega (recepción, empaque), Ventas (reservas), Producción (estaciones) e Insumos (INSUMOS CRAZY 2026 y
          salidas)
        </Source>
      </>
    );
  if (section === 'accounts')
    return (
      <>
        <PageHead
          title="Cuentas y remisiones"
          description="Lo que se debe a satélites y a proveedores de insumos, con la cartera de remisiones por antigüedad."
        />
        <div className="adm-tiles">
          <Tile
            label="Cuentas de satélites preparadas"
            value={money(amount(billed))}
            note="Pendientes de firma y pago"
          />
          <Tile label="Listas para preparar" value={money(amount(ready))} note={`${ready.length} asignaciones`} />
          <Tile label="Remisiones · debe" value={money(total(owed))} note={`${owed.length} remisiones`} />
          <Tile label="Remisiones · cancelado" value={money(total(paid))} note={`${paid.length} remisiones`} />
        </div>
        <CarteraHeat />
        <section className="production-panel">
          <h2>Cuentas de cobro de satélites</h2>
          {[...billed, ...ready, ...held].length ? (
            <div className="wk-table-wrap">
              <table className="wk-table">
                <thead>
                  <tr>
                    <th>Corte</th>
                    <th>Satélite</th>
                    <th>Valor</th>
                    <th>Estado</th>
                    <th>Pago</th>
                    <th>Observaciones de pago</th>
                  </tr>
                </thead>
                <tbody>
                  {[...billed, ...ready, ...held].map(({ c, a }) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{cutTitle(c)}</strong>
                      </td>
                      <td>{provider(a)}</td>
                      <td>{money(assignmentAmount(a))}</td>
                      <td>{assignmentStatus(a, c).label}</td>
                      <td>
                        {payStatus(a, c).label}
                        {paidAmount(a) > 0 && <small>Pagado: {money(paidAmount(a))}</small>}
                      </td>
                      <td>{a.bill?.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Ninguna asignación tiene referencias finales todavía.</p>
          )}
          <p className="wk-caption">
            Cada cuenta es por corte. Las tarifas, las cuentas y los pagos (70 % y 30 % con tintorería, o el total) se
            registran en Satélites y pagos.
          </p>
        </section>
        <Receivables ops={ops} send={send} canPay={!!user?.caps?.includes('payments')} />
        <section className="production-panel">
          <h2>Remisiones por pagar · debe</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Remisión</th>
                  <th>Proveedor</th>
                  <th>Valor</th>
                  <th>Responsable</th>
                </tr>
              </thead>
              <tbody>
                {owed.slice(0, 40).map((b, i) => (
                  <tr key={i}>
                    <td>{/^\d{4}-/.test(b.date || '') ? fmt(b.date) : b.date || '—'}</td>
                    <td>{b.rem}</td>
                    <td>{b.supplier}</td>
                    <td>{money(b.value)}</td>
                    <td>{b.owner || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {owed.length > 40 && (
            <p className="wk-caption">
              Se muestran 40 de {owed.length}. La lista completa está en Corte y producción → Insumos.
            </p>
          )}
        </section>
        <Source>Satélites (cuentas de cobro) y REMISIONES 2026</Source>
      </>
    );
  if (section === 'permissions')
    return (
      <>
        <PageHead
          title="Permisos"
          description="Qué registra y qué consulta cada área sobre la información compartida."
        />
        <AuthKeyPanel ops={ops} send={send} isMartha={!!user?.caps?.includes('authorize')} />
        {conServidor && user?.caps?.includes('authorize') && <CuentasPanel />}
        <section className="production-panel">
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Área</th>
                  <th>Registra</th>
                  <th>Consulta</th>
                  <th>No ve</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Ventas</strong>
                    <small>Asesoras y un jefe de Ventas</small>
                  </td>
                  <td>
                    Órdenes de pedido, clientes, corrección de devueltas, revisión y envío a Bodega. Adiela crea
                    artículos y fija precios
                  </td>
                  <td>Precios de venta, disponibilidad por color, novedades de Bodega</td>
                  <td>Costos, tarifas de satélites, cuentas, remisiones, producción</td>
                </tr>
                <tr>
                  <td>
                    <strong>Locales</strong>
                  </td>
                  <td>
                    Remisiones con descuento manual, clientes, movimientos de su propio local, pedido y recepción de
                    surtido
                  </td>
                  <td>Precios de venta por lista, saldo de los tres locales</td>
                  <td>Costo promedio, producción, tarifas de satélites, cuentas y remisiones de proveedores</td>
                </tr>
                <tr>
                  <td>
                    <strong>Corte y producción</strong>
                  </td>
                  <td>
                    Cortes, rutas, estaciones, asignación a satélites, seguimiento, terminación, cuentas de cobro,
                    salidas de insumos
                  </td>
                  <td>Tarifas de satélites, insumos, recepciones de Bodega</td>
                  <td>Precios de venta, órdenes de clientes, costos consolidados</td>
                </tr>
                <tr>
                  <td>
                    <strong>Bodega</strong>
                  </td>
                  <td>
                    Recepción y clasificación, correcciones, empaque, novedades, ubicaciones, despacho, surtido de
                    locales
                  </td>
                  <td>Órdenes liberadas con cliente, color y talla; referencias terminadas; pedidos de surtido</td>
                  <td>Precios, costos, tarifas, cuentas y remisiones</td>
                </tr>
                <tr>
                  <td>
                    <strong>Administración</strong>
                    <small>Martha y contabilidad</small>
                  </td>
                  <td>Martha crea artículos y fija precios. Contabilidad solo consulta</td>
                  <td>Todo: costos, inventarios, cuentas, remisiones y el estado de cada área</td>
                  <td>—</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="wk-caption">
            {conServidor ? (
              <>
                El servidor aplica estas reglas: cada área recibe solo sus datos y cada cambio queda guardado con
                usuario, fecha y hora. Producción no recibe tarifas ni cuentas.
              </>
            ) : (
              <>
                Estas reglas ya se aplican en la demo: cada área abre solo sus pantallas y cada acción comprueba el
                perfil activo. Bodega no muestra precios ni costos en ninguna pantalla. Falta confirmar si Producción
                debe ver tarifas y cuentas. La demo tiene ocho usuarios con entrada por clave de demostración: Martha,
                Contabilidad, Adiela, Producción, Bodega y uno por local. Usuarios con contraseña propia, jerarquías y
                auditoría requieren servidor.
              </>
            )}
          </p>
        </section>
      </>
    );
  return (
    <>
      <PageHead
        title="Resumen general"
        description="El estado de Crazy Kids con lo que cada área ha registrado en COLOSO."
      />
      <div className="adm-tiles">
        <Tile
          label="Remisiones de locales"
          value={ops.retail.remissions.length}
          note={money(ops.retail.remissions.reduce((n, x) => n + x.total, 0))}
        />
        <Tile
          label="Órdenes de pedido"
          value={ops.orders.length}
          note={Object.entries(byStatus)
            .map(([s, v]) => `${v.n} ${s.toLowerCase()}`)
            .join(' · ')}
        />
        <Tile
          label="Cortes en producción"
          value={cuts.length - stations.bodega.cuts}
          note={`${stations.bodega.cuts} ya en bodega`}
        />
        <Tile
          label="Prendas disponibles"
          value={refs.reduce((n, r) => n + r.free, 0)}
          note={`${refs.reduce((n, r) => n + r.held, 0)} reservadas`}
        />
        <Tile
          label="Cuentas por preparar"
          value={money(amount(ready))}
          note={`${held.length} por recibir o corregir`}
        />
        <Tile label="Remisiones por pagar" value={money(total(owed))} note={`${owed.length} en estado debe`} />
      </div>
      <section className="production-panel">
        <h2>Ventas</h2>
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Estado</th>
                <th>Órdenes</th>
                <th>Prendas</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(byStatus).map(([s, v]) => (
                <tr key={s}>
                  <td>
                    <strong>{s}</strong>
                  </td>
                  <td>{v.n}</td>
                  <td>{v.units}</td>
                  <td>{money(v.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="wk-caption">Órdenes de la demo, con datos ilustrativos.</p>
      </section>
      <section className="production-panel">
        <h2>Producción por estación</h2>
        <div className="adm-tiles small">
          {boardStations.map(([k, l]) => (
            <Tile
              key={k}
              label={l}
              value={stations[k].cuts}
              note={`${stations[k].units.toLocaleString('es-CO')} prendas`}
            />
          ))}
        </div>
        <p className="wk-caption">Cortes reales de 2026 más los ejemplos de práctica.</p>
      </section>
      <SatelliteStats ops={ops} />
      <Source>Ventas, Corte y producción, Bodega e Insumos</Source>
    </>
  );
}

// Pagos de clientes mayoristas (50/50): lo que falta por cobrar en cada orden. Martha y Yazmín registran pagos aquí;
// Adiela también puede hacerlo desde la orden en Ventas.
function Receivables({ ops, send, canPay }) {
  const [open, setOpen] = useState('');
  const rows = ops.orders
    .filter((o) => o.status !== 'Devuelto' && orderTotal(o) > 0)
    .map((o) => ({ o, st: paymentState(o) }))
    .filter(({ st }) => st.due > 0)
    .sort((a, b) => b.st.due - a.st.due);
  const due = rows.reduce((n, r) => n + r.st.due, 0);
  return (
    <section className="production-panel">
      <h2>Pagos de clientes mayoristas · 50/50</h2>
      <p>
        {rows.length} órdenes con saldo · <strong>{money(due)}</strong> por cobrar
      </p>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Pedido</th>
              <th>Total</th>
              <th>Pagado</th>
              <th>Saldo</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 30).map(({ o, st }) => (
              <React.Fragment key={o.id}>
                <tr>
                  <td>
                    <strong>
                      {o.id} · {o.client}
                    </strong>
                    <small>{o.status}</small>
                  </td>
                  <td>{money(st.total)}</td>
                  <td>{money(st.paid)}</td>
                  <td>
                    <strong>{money(st.due)}</strong>
                  </td>
                  <td>{st.label}</td>
                  <td>
                    <button className="wk-btn" onClick={() => setOpen(open === o.id ? '' : o.id)}>
                      {open === o.id ? 'Cerrar' : canPay ? 'Registrar pago' : 'Ver pagos'}
                    </button>
                  </td>
                </tr>
                {open === o.id && (
                  <tr>
                    <td colSpan={6}>
                      <ClientPayments order={o} send={send} canPay={canPay} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Llave de autorización de Martha: rebajas y descuentos en remisiones, cambios de precio en la orden de pedido y
// anular pagos ya registrados. La de la demo es de ejemplo y se cambia aquí.
function AuthKeyPanel({ ops, send, isMartha }) {
  const [current, setCurrent] = useState(''),
    [next, setNext] = useState('');
  return (
    <section className="production-panel auth-key">
      <div className="wk-section-head">
        <div>
          <h2>Llave de autorización</h2>
          <p>
            Martha la tiene. Autoriza cambios de precio en la orden de pedido y anular pagos ya registrados (de clientes
            y de satélites). Las rebajas de los locales ya no la piden.
          </p>
        </div>
        <span className="wk-status">
          {ops.authKey ? (conServidor ? 'Guardada en el servidor' : 'Llave propia') : 'Llave de ejemplo: 7777'}
        </span>
      </div>
      {isMartha ? (
        <div className="pay-row">
          <label>
            Llave actual
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label>
            Llave nueva · 4 a 8 números
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              value={next}
              onChange={(e) => setNext(e.target.value)}
            />
          </label>
          <button
            className="wk-btn primary"
            disabled={!current || !/^\d{4,8}$/.test(next)}
            onClick={() => {
              if (send('AUTH_KEY', { current, next }, 'Llave cambiada.')) {
                setCurrent('');
                setNext('');
              }
            }}
          >
            Cambiar llave
          </button>
        </div>
      ) : (
        <p className="wk-caption">Solo Martha cambia la llave.</p>
      )}
    </section>
  );
}

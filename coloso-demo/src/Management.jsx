import React, { useState } from 'react';
import { Users, ShoppingBag, CheckCircle2, ArrowRight, PackageCheck, FileText, Link2 } from 'lucide-react';
import { Button, Tag } from './ui.jsx';
import { currentProducts, commercialStage, stages, money, number } from './model.js';

export function Management({ state, dispatch, act }) {
  const catalog = currentProducts(state);
  const [prices, setPrices] = useState(() => Object.fromEntries(catalog.map((p) => [p.id, p.price])));
  const openValue = state.step >= 3 && state.step < 6 ? state.order.total : state.repeat?.total || 0;
  const sales = state.step >= 6 ? state.order.total : 0;
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">EQUIPO Y CATÁLOGO</span>
          <h1>Asigna la atención. Mantén el catálogo.</h1>
          <p>Explora el trabajo de dirección, del equipo comercial y de marca.</p>
        </div>
        <Tag>Base + propuesta</Tag>
      </div>
      <div className="management-grid">
        <section className="panel management-panel">
          <div className="panel-heading">
            <h2>Responsable de la tienda</h2>
            <Users size={18} />
          </div>
          <p>Transfiere la atención de {state.profile.store}. Conserva sus pedidos y la bitácora.</p>
          <div className="owner-choices">
            {['Ana María', 'Camilo'].map((name) => (
              <button
                key={name}
                className={state.owner === name ? 'selected' : ''}
                onClick={() => act({ type: 'ASSIGN', value: name }, `${name} tiene la siguiente acción.`)}
                aria-pressed={state.owner === name}
              >
                <span className="avatar lilac">{name === 'Camilo' ? 'CA' : 'AM'}</span>
                <span>
                  <strong>{name}</strong>
                  <small>Asesor de ejemplo</small>
                </span>
                {state.owner === name && <CheckCircle2 size={17} />}
              </button>
            ))}
          </div>
          <Tag tone="neutral">Etapa: {stages[commercialStage(state)]}</Tag>
          <p className="fine-print">
            La base guarda un responsable. La propuesta agrega cuentas de usuario, permisos por rol y metas.
          </p>
        </section>
        <section className="panel management-panel forecast-panel">
          <div className="panel-heading">
            <h2>Metas y pronóstico</h2>
            <Tag>Propuesta</Tag>
          </div>
          <label>
            <span>Meta del asesor en el escenario</span>
            <div className="number-input">
              <input
                aria-label="Meta del asesor"
                type="number"
                min="0"
                step="10000"
                value={state.target}
                onChange={(e) => dispatch({ type: 'METRIC_SETTING', key: 'target', value: e.target.value })}
              />
              <small>COP</small>
            </div>
          </label>
          <div className="target-track">
            <span style={{ width: `${state.target > 0 ? Math.min(100, (sales / state.target) * 100) : 0}%` }} />
          </div>
          <p>
            {money(sales)} de {money(state.target)} ·{' '}
            {state.target > 0 ? number(Math.round((sales / state.target) * 100)) : 0} %
          </p>
          <label className="forecast-slider">
            <span>
              Probabilidad supuesta de cierre <b>{state.probability} %</b>
            </span>
            <input
              aria-label="Probabilidad supuesta de cierre"
              type="range"
              min="0"
              max="100"
              value={state.probability}
              onChange={(e) => dispatch({ type: 'METRIC_SETTING', key: 'probability', value: e.target.value })}
            />
          </label>
          <div className="forecast-value">
            <span>Valor abierto ponderado</span>
            <strong>{money((openValue * state.probability) / 100)}</strong>
          </div>
          <p className="fine-print">
            Multiplica {money(openValue)} de pedidos abiertos por la probabilidad. Calibra cada etapa con el histórico
            real antes de pronosticar ventas.
          </p>
        </section>
      </div>
      <section className="panel catalog-management">
        <div className="panel-heading">
          <div>
            <h2>Precios del catálogo</h2>
            <p>Edita el precio. Abre el catálogo para consultar el cambio.</p>
          </div>
          <Tag tone="green">Administración existente</Tag>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Referencia</th>
                <th>Producto</th>
                <th>Fotografía</th>
                <th>Precio mayorista COP</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {catalog.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>
                    <Tag tone={p.id === 'CK-1210' ? 'green' : 'amber'}>
                      {p.id === 'CK-1210' ? '8 fotos + video' : 'Por entregar'}
                    </Tag>
                  </td>
                  <td>
                    <input
                      aria-label={`Precio ${p.id}`}
                      type="number"
                      min="1"
                      value={prices[p.id]}
                      onChange={(e) => setPrices({ ...prices, [p.id]: e.target.value })}
                    />
                  </td>
                  <td>
                    <button
                      className="text-button small"
                      disabled={
                        !Number.isFinite(Number(prices[p.id])) ||
                        Number(prices[p.id]) <= 0 ||
                        Number(prices[p.id]) === p.price
                      }
                      onClick={() =>
                        act(
                          { type: 'CATALOG_PRICE', id: p.id, value: prices[p.id] },
                          `Precio de ${p.id} actualizado en el catálogo demo.`,
                        )
                      }
                    >
                      Guardar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="catalog-admin-footer">
          <p className="fine-print">
            Los pedidos enviados conservan el precio original. Entrega el maestro y las fotografías reales para
            sustituir las referencias de muestra.
          </p>
          <button
            className="text-button"
            onClick={() => {
              location.hash = '/demo/catalog';
            }}
          >
            Abrir catálogo <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </>
  );
}

export function Integrations({ state, dispatch, act }) {
  const canReserve =
    state.step >= 5 && !state.integration.reserved && state.order.lines.every((p) => state.stock[p.id] >= p.units);
  return (
    <>
      <div className="page-title">
        <div>
          <span className="eyebrow">FASE 05 / INTEGRACIONES</span>
          <h1>Conecta el pedido con la operación</h1>
          <p>Explora la reserva de existencias y el paso a facturación con datos de ejemplo.</p>
        </div>
        <Tag>Propuesta por definir</Tag>
      </div>
      <div className="integration-flow">
        <span>
          <ShoppingBag size={21} />
          Pedido confirmado
        </span>
        <ArrowRight size={17} />
        <span>
          <PackageCheck size={21} />
          Inventario
        </span>
        <ArrowRight size={17} />
        <span>
          <FileText size={21} />
          Borrador contable
        </span>
      </div>
      <div className="management-grid">
        <section className="panel integration-panel">
          <div className="panel-heading">
            <div>
              <h2>Reserva las prendas</h2>
              <p>La simulación descuenta una vez las unidades del pedido.</p>
            </div>
            <Tag tone={state.integration.reserved ? 'green' : 'neutral'}>
              {state.integration.reserved ? 'Reserva registrada' : 'Reserva pendiente'}
            </Tag>
          </div>
          {currentProducts(state).map((p) => (
            <div className="stock-line" key={p.id}>
              <span>
                <strong>{p.name}</strong>
                <small>{p.id}</small>
              </span>
              <div>
                <strong>{number(state.stock[p.id])}</strong>
                <small>disponibles demo</small>
              </div>
            </div>
          ))}
          <div className="integration-action">
            <Button
              disabled={!canReserve}
              onClick={() => act({ type: 'RESERVE' }, 'Reserva simulada. Inventario y pedido comparten la referencia.')}
            >
              {state.integration.reserved ? 'Inventario actualizado' : 'Simular reserva'}
            </Button>
            <p className="fine-print">
              {state.step < 5
                ? 'Confirma un pedido para habilitar la reserva.'
                : state.integration.reserved
                  ? `El inventario reservó ${state.order.units} prendas para ${state.order.code}.`
                  : 'La reserva exige disponibilidad para todas las referencias.'}
            </p>
          </div>
        </section>
        <section className="panel integration-panel">
          <div className="panel-heading">
            <div>
              <h2>Entrega el pedido a contabilidad</h2>
              <p>Define el software antes de construir la conexión.</p>
            </div>
            <Link2 size={19} />
          </div>
          <div className="accounting-form">
            <label>
              <span>Software contable</span>
              <select
                aria-label="Software contable"
                value={state.integration.software}
                onChange={(e) => dispatch({ type: 'SOFTWARE', value: e.target.value })}
              >
                <option>Por definir</option>
                <option>ERP de ejemplo</option>
              </select>
            </label>
            <div className="accounting-document">
              <FileText size={30} strokeWidth={1} />
              <strong>{state.integration.invoice || 'Borrador del pedido'}</strong>
              <span>{state.order?.code || 'Completa el pedido'}</span>
              <b>{money(state.order?.total || 0)}</b>
              <small>Documento de ejemplo. Sin validez fiscal.</small>
            </div>
            <Button
              disabled={state.step < 6 || state.integration.software === 'Por definir' || !!state.integration.invoice}
              onClick={() => act({ type: 'INVOICE' }, 'Borrador DEMO-F2048 creado. Ningún documento fiscal emitido.')}
            >
              {state.integration.invoice ? 'Borrador registrado' : 'Simular borrador contable'}
            </Button>
            <p className="fine-print">
              Verifica el pago y selecciona el ERP de ejemplo. Define impuestos, numeración y reglas contables con el
              proveedor antes de implementar.
            </p>
          </div>
        </section>
      </div>
      <div className="report-direction">
        <span className="eyebrow">ACUERDA EL ALCANCE DE LA CONEXIÓN</span>
        <div>
          <p>
            <strong>Identifica el software.</strong> Confirma qué sistema controla inventario y facturación.
          </p>
          <p>
            <strong>Define las reglas.</strong> Acuerda reservas, impuestos, devoluciones y actualización de
            existencias.
          </p>
          <p>
            <strong>Valida un pedido.</strong> Verifica los datos que cada sistema recibe antes de activar la conexión.
          </p>
        </div>
      </div>
    </>
  );
}

// Piezas compartidas por todas las áreas de COLOSO. Viven aquí para que ningún área dependa de Operations.jsx.
import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { IconoMolde } from './icons.jsx';
import { orderUnits, packedUnits } from '../operationsModel.js';

export function PageHead({ title, description, children }) {
  return (
    <div className="wk-page-head">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Back({ onClick, children = 'Volver a pedidos' }) {
  return (
    <button className="wk-back" onClick={onClick}>
      <ArrowLeft size={16} />
      {children}
    </button>
  );
}
export function Status({ value }) {
  return (
    <span
      className={`wk-status ${value === 'Despachado' ? 'success' : ['Devuelto', 'Incompleto'].includes(value) ? 'warning' : value === 'En empaque' ? 'active' : ''}`}
    >
      {value}
    </span>
  );
}
export function Empty({ title, children }) {
  return (
    <div className="wk-empty">
      <IconoMolde size={56} className="wk-empty-art" />
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
export function History({ ops, id }) {
  const events = ops.history.filter((h) => h.id === id);
  return (
    <details className="wk-history">
      <summary>Historial del pedido · {events.length} movimientos</summary>
      {events.length ? (
        events
          .slice()
          .reverse()
          .map((h, i) => (
            <p key={i}>
              <time>
                {new Date(h.time).toLocaleString('es-CO', {
                  timeZone: 'America/Bogota',
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </time>
              {h.text}
            </p>
          ))
      ) : (
        <p>Registro de ejemplo pendiente de revisión.</p>
      )}
    </details>
  );
}

export function OrderNext({ order }) {
  const pending = orderUnits(order) - packedUnits(order);
  const [owner, next] =
    order.status === 'En revisión'
      ? ['Ventas', 'Confirmar disponibilidad por color y destino; enviar a Bodega.']
      : order.status === 'Devuelto'
        ? ['Adiela', 'Corregir la orden y volver a enviarla a revisión.']
        : order.status === 'Despachado'
          ? [
              'Seguimiento comercial',
              'Consultar destino y contenido del envío. La entrega al cliente aún no se registra.',
            ]
          : order.issue
            ? ['Bodega y Ventas', `Resolver la novedad: ${order.issue}. ${pending} prendas pendientes de empaque.`]
            : [
                'Bodega',
                pending
                  ? `Empacar ${pending} prendas restantes, respetando color, talla y cliente.`
                  : 'Verificar destinatario, contenido y lonas; confirmar despacho. Con varias tiendas, cada una sale por separado.',
              ];
  return (
    <div className="assignment-next">
      <strong>Siguiente paso · {owner}</strong>
      <p>{next}</p>
    </div>
  );
}

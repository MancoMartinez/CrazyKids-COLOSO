// Estado de salida de un pedido en Bodega con la marca Crazy Kids (tablero, 15 dic: «UX de despachado, despachado
// parcial y finalizado en bodega», con lemas, logo, tipografía y colores). Solo muestra; no registra nada.
//   parcial    → ya salió una parte (entregas por referencia o por tienda) y la orden sigue abierta.
//   finalizado → la orden quedó Despachada: salió todo, en una o varias entregas.
//   incompleto → faltó algo y Ventas lo ve antes de que el cliente reclame.
import React from 'react';
import CrazyLogo from './CrazyLogo.jsx';
import { orderUnits, sum } from '../operationsModel.js';
import { lineKey } from '../colorInventory.js';

export function dispatchState(order) {
  if (!order) return null;
  const shipments = Object.entries(order.shipments || {}),
    total = orderUnits(order);
  const sentLines = new Set(shipments.flatMap(([, x]) => x.lines || []));
  const branchSent = new Set(shipments.filter(([k]) => !k.startsWith('parcial-')).map(([k]) => k));
  const sentUnits = order.lines
    .filter((l) => sentLines.has(lineKey(l)) || (l.branch && branchSent.has(l.branch)))
    .reduce((n, l) => n + sum(l.quantities), 0);
  const deliveries = shipments.length;
  if (order.status === 'Despachado')
    return {
      kind: 'final',
      label: 'Despacho finalizado',
      total,
      sentUnits: total,
      deliveries: Math.max(1, deliveries),
    };
  if (order.status === 'Incompleto' || order.issue)
    return { kind: 'incompleto', label: 'Incompleto', total, sentUnits, deliveries };
  if (deliveries > 0) return { kind: 'parcial', label: 'Despacho parcial', total, sentUnits, deliveries };
  return { kind: 'empaque', label: 'En empaque', total, sentUnits: 0, deliveries: 0 };
}

const LEMA = {
  final: 'TU ONDA, TU MUNDO, TU ROPA.',
  parcial: 'TU ONDA, TU MUNDO…',
  incompleto: 'FALTA POCO.',
};

export default function DispatchSeal({ order }) {
  const st = dispatchState(order);
  if (!st || st.kind === 'empaque') return null;
  // Las salidas parciales solo aparecen cuando el pedido salió en más de una entrega.
  const split = st.kind === 'parcial' || st.deliveries > 1;
  const steps = [
    ['empaque', 'Empacado'],
    ...(split ? [['parcial', `Salidas parciales${st.deliveries ? ` · ${st.deliveries}` : ''}`]] : []),
    ['final', st.kind === 'final' ? 'Finalizado' : 'Falta la última salida'],
  ];
  const reached = st.kind === 'final' ? steps.length : st.kind === 'parcial' ? 2 : 1;
  const share = st.total ? Math.round((st.sentUnits / st.total) * 100) : 0;
  return (
    <section className={`dispatch-seal seal-${st.kind}`} aria-label={`Estado de salida: ${st.label}`}>
      <div className="seal-mark">
        <CrazyLogo
          variant="symbol"
          tone={st.kind === 'incompleto' ? 'ink' : 'gradient'}
          height={64}
          title="Crazy Kids"
        />
      </div>
      <div className="seal-body">
        <small className="seal-kicker">Bodega · pedido {order.invoice || order.id.replace('DEMO-', '')}</small>
        <h2>{st.label}</h2>
        <p className="seal-lema">{LEMA[st.kind]}</p>
        <p className="seal-detail">
          {st.kind === 'final'
            ? `Salieron las ${st.total.toLocaleString('es-CO')} prendas${st.deliveries > 1 ? ` en ${st.deliveries} entregas` : ''}${order.packages ? ` · ${order.packages} ${order.packages === 1 ? 'lona' : 'lonas'}` : ''}.`
            : st.kind === 'parcial'
              ? `${st.sentUnits.toLocaleString('es-CO')} de ${st.total.toLocaleString('es-CO')} prendas ya salieron en ${st.deliveries} ${st.deliveries === 1 ? 'entrega' : 'entregas'}. La orden se cierra con la última.`
              : 'Quedó una novedad. Ventas ya la ve; resuélvela para continuar.'}
        </p>
      </div>
      {st.kind !== 'incompleto' && (
        <div className="seal-track">
          <ol>
            {steps.map(([k, l], i) => (
              <li key={k} className={i < reached ? 'on' : ''}>
                <b>{i + 1}</b>
                {l}
              </li>
            ))}
          </ol>
          <div className="seal-bar" role="img" aria-label={`${share} % despachado`}>
            <i style={{ width: `${share}%` }} />
          </div>
          <small>{share} % despachado</small>
        </div>
      )}
    </section>
  );
}

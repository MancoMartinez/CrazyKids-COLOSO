// Piezas de Corte y producción que también usan Bodega y Administración: curva, cuenta del satélite y siguiente paso.
import React, { useState } from 'react';
import { ArrowRight, Check, Plus, Scissors, Package, AlertTriangle } from 'lucide-react';
import { sum } from './operationsModel.js';
import {
  productionStages,
  productionRefs,
  assignmentStatus,
  payable,
  assignmentAmount,
  outputPending,
  allSizes as sizes,
  pcurve as curve,
  boardStations,
  cutStations,
  cutLocations,
  cutTitle,
  cutNumber,
  isExample,
  preDone,
  unassigned,
  stageName,
  routeText,
} from './productionModel.js';
import {
  RoutePanel,
  PreStationsPanel,
  TrackPanel,
  FinishingFloor,
  StationsBoard,
  FinishingQueue,
  CutSummary,
  RouteChips,
  fmt,
} from './ProductionStations.jsx';
import { money } from './model.js';
import { PrintButton } from './OperationsDocuments.jsx';

const count = (c) => sum(c.quantities);
const providerName = (p, a) => p.providers.find((x) => x.id === a.providerId)?.name || 'Sin asignar';
const q = (o, s) => o?.[s] || 0;
const used = (c) => sizes.filter((s) => q(c.quantities, s) > 0);
const kinds = ['Principales', 'Todos', 'Forros y complementos', 'Muestras y retazos', 'Ejemplos de práctica'];
const inKind = (c, k) =>
  k === 'Todos' ||
  (k === 'Ejemplos de práctica'
    ? isExample(c)
    : k === 'Principales'
      ? c.source !== 'excel' || c.kind === 'Principal'
      : k === 'Forros y complementos'
        ? ['Forro', 'Complemento'].includes(c.kind)
        : ['Muestra', 'Retazeado'].includes(c.kind));

export function CurveTable({ rows }) {
  const columns = sizes.filter((s) => rows.some((r) => q(r.quantities, s) !== 0));
  return (
    <div className="wk-table-wrap">
      <table className="wk-table">
        <thead>
          <tr>
            <th>Detalle</th>
            {columns.map((s) => (
              <th key={s}>Talla {s}</th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <strong>{r.label}</strong>
              </td>
              {columns.map((s) => (
                <td key={s}>{r.quantities[s] || '—'}</td>
              ))}
              <td>
                <strong>{sum(r.quantities)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductionBill({ bill: b }) {
  return (
    <article className="work-document production-bill">
      <header>
        <h2>Cuenta de cobro</h2>
        <strong>{b.code}</strong>
      </header>
      <p>
        {b.payer} debe a <strong>{b.supplier}</strong> · Identificación {b.supplierId}
      </p>
      <p>
        Corte {b.cut} · asignación {b.assignment}
      </p>
      <table>
        <thead>
          <tr>
            <th>Referencia / color</th>
            <th>Cantidad</th>
            <th>Tarifa</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {b.lines.map((l, i) => (
            <tr key={i}>
              <td>
                {l.ref} · {l.color}
              </td>
              <td>{l.quantity}</td>
              <td>{money(l.rate)}</td>
              <td>{money(l.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan="3">Total</th>
            <td>{money(b.total)}</td>
          </tr>
        </tfoot>
      </table>
      {b.notes && (
        <p>
          <strong>Observaciones de pago:</strong> {b.notes}
        </p>
      )}
      <div className="doc-signatures">
        <p>
          Firma del proveedor
          <br />
          ____________________________
        </p>
      </div>
      <footer>Documento de demostración para revisión contable. Pendiente de firma y pago.</footer>
    </article>
  );
}

export function BillButton({ a, c, provider, send, disabled = false }) {
  const [notes, setNotes] = useState('');
  return (
    <div className="production-actions">
      <label>
        Observaciones de pago
        <input
          maxLength={200}
          placeholder="Ej.: prenda dañada, valor negociado"
          disabled={!payable(a)}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <button
        className="wk-btn primary"
        disabled={disabled || !payable(a) || !provider.document}
        onClick={() =>
          send('PROD_BILL', { cutId: c.id, assignmentId: a.id, notes }, 'Cuenta preparada. Pendiente de firma y pago.')
        }
      >
        Preparar cuenta de cobro
      </button>
    </div>
  );
}

export function AssignmentNext({ a, c }) {
  const s = assignmentStatus(a, c);
  return (
    <div className="assignment-next">
      <strong>Siguiente paso · {s.owner}</strong>
      <p>{s.next}</p>
      <div className="warehouse-legend">
        <span>{a.stage === 'Terminado' ? 'Producción terminada' : 'Producción en curso'}</span>
        <span>
          {a.outputs.length && a.outputs.every((o) => o.receipt) ? 'Recepción registrada' : 'Recepción pendiente'}
        </span>
        <span>{a.bill ? 'Cuenta: preparada' : payable(a) ? 'Lista para preparar cuenta' : 'Cuenta bloqueada'}</span>
      </div>
    </div>
  );
}

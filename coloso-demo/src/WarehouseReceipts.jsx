// Bodega recibe los cortes terminados que entrega Producción. Vive aparte para que Bodega no dependa de la pantalla de Producción.
import React, { useState } from 'react';
import { ArrowRight, Check, Plus, Scissors, Package, AlertTriangle } from 'lucide-react';
import { PageHead, Back, Empty } from './ui/work.jsx';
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

import { CurveTable, ProductionBill, BillButton, AssignmentNext } from './ProductionParts.jsx';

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

export function ProductionReceipts({ ops, send, section }) {
  const [chosen, setChosen] = useState('');
  const p = ops.production;
  const outputs = p.cuts.flatMap((c) => c.assignments.flatMap((a) => a.outputs.map((o) => ({ c, a, o }))));
  const pending = outputs.filter(({ o }) => !o.receipt),
    imperfects = outputs.filter(({ o }) => o.receipt && outputPending(o) > 0),
    received = outputs.filter(({ o }) => o.receipt);
  const list = section === 'imperfects' ? imperfects : pending,
    selected = list.find((x) => x.o.id === chosen) || list[0];
  return (
    <>
      <PageHead
        title={section === 'imperfects' ? 'Imperfectos y corrección' : 'Cortes terminados'}
        description={
          section === 'imperfects'
            ? 'Prendas separadas del inventario vendible. Registra su regreso cuando estén corregidas.'
            : 'Recibe las referencias definidas en terminación. Clasifica las cantidades antes de incorporarlas al inventario.'
        }
      />
      <div className="warehouse-legend">
        <span>
          <Package size={16} />
          Aptas: ingresan al inventario
        </span>
        <span>
          <AlertTriangle size={16} />
          Corrección: regresan a fábrica
        </span>
        <span>Promoción: saldo separado</span>
      </div>
      <nav className="reference-tabs">
        {list.map((x) => (
          <button key={x.o.id} aria-pressed={selected?.o.id === x.o.id} onClick={() => setChosen(x.o.id)}>
            <strong>
              Corte {cutNumber(x.c)} · {x.o.ref}
            </strong>
            <span>
              {x.o.color} · {sum(x.o.quantities)} prendas
            </span>
            <small>{providerName(p, x.a)}</small>
          </button>
        ))}
      </nav>
      {selected &&
        (section === 'imperfects' ? (
          <section className="production-panel">
            <h2>
              Corte {cutNumber(selected.c)} · {selected.o.ref}
            </h2>
            <p>
              {providerName(p, selected.a)} · {selected.o.color}
            </p>
            <CurveTable
              rows={[
                { label: 'Por corregir / devolución a fábrica', quantities: selected.o.receipt.repair },
                { label: 'Promoción · fuera de inventario regular', quantities: selected.o.receipt.promotion },
                { label: 'Ya corregidas y recibidas', quantities: selected.o.receipt.corrected },
              ]}
            />
            {sizes
              .filter((s) => selected.o.receipt.repair[s] > 0)
              .map((s) => (
                <div className="production-actions" key={s}>
                  <strong>
                    Talla {s} · {selected.o.receipt.repair[s]} por corregir
                  </strong>
                  <button
                    className="wk-btn"
                    onClick={() =>
                      send(
                        'PROD_REPAIR',
                        {
                          cutId: selected.c.id,
                          assignmentId: selected.a.id,
                          outputId: selected.o.id,
                          size: s,
                          quantity: 1,
                        },
                        'Una prenda corregida ingresó al inventario.',
                      )
                    }
                  >
                    Recibir 1 corregida
                  </button>
                </div>
              ))}
            {sizes
              .filter((s) => selected.o.receipt.promotion[s] > 0)
              .map((s) => (
                <div className="production-actions" key={`promo-${s}`}>
                  <strong>
                    Talla {s} · {selected.o.receipt.promotion[s]} en promoción
                  </strong>
                  <button
                    className="wk-btn"
                    onClick={() =>
                      send(
                        'PROD_RECLASSIFY',
                        {
                          cutId: selected.c.id,
                          assignmentId: selected.a.id,
                          outputId: selected.o.id,
                          size: s,
                          quantity: 1,
                        },
                        'Prenda enviada a corrección; sigue fuera del inventario disponible.',
                      )
                    }
                  >
                    Enviar 1 a corrección
                  </button>
                </div>
              ))}
            <p className="wk-caption">
              La cuenta del proveedor espera la corrección completa. Promoción permanece separada del inventario y se
              paga normal al satélite; si hubo daño del satélite, la negociación se anota en observaciones de pago.
            </p>
          </section>
        ) : (
          <ReceiptForm key={selected.o.id} {...selected} p={p} send={send} />
        ))}
      {!selected && (
        <Empty
          title={section === 'imperfects' ? 'No hay imperfectos pendientes' : 'No hay cortes pendientes de recepción'}
        >
          {section === 'imperfects'
            ? 'Aquí aparecen las prendas marcadas para corrección o promoción al recibir.'
            : 'Confirma una terminación en Corte y producción para recibir sus referencias aquí.'}
        </Empty>
      )}
      {section !== 'imperfects' && received.length > 0 && (
        <section className="production-panel">
          <h2>Recepciones registradas</h2>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Corte / referencia</th>
                  <th>Proveedor</th>
                  <th>Color</th>
                  <th>Aptas</th>
                  <th>Corrección</th>
                  <th>Promoción</th>
                </tr>
              </thead>
              <tbody>
                {received.map(({ c, a, o }) => (
                  <tr key={o.id}>
                    <td>
                      {cutNumber(c)} / {o.ref}
                    </td>
                    <td>{providerName(p, a)}</td>
                    <td>{o.color}</td>
                    <td>{sum(o.receipt.good)}</td>
                    <td>{sum(o.receipt.repair)}</td>
                    <td>{sum(o.receipt.promotion)}</td>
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

function ReceiptForm({ c, a, o, p, send }) {
  const [good, setGood] = useState(curve()),
    [repair, setRepair] = useState(curve()),
    [promotion, setPromotion] = useState(curve()),
    [verified, setVerified] = useState(false);
  const valid = sizes.every(
    (s) =>
      [good[s], repair[s], promotion[s]].every((n) => Number.isSafeInteger(n) && n >= 0) &&
      good[s] + repair[s] + promotion[s] === q(o.quantities, s),
  );
  return (
    <section className="production-panel">
      <h2>
        Corte {cutNumber(c)} · {o.ref}
      </h2>
      <p>
        {providerName(p, a)} · {o.color} · {o.finish}
      </p>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Talla</th>
              <th>Esperadas</th>
              <th>Aptas</th>
              <th>Corrección</th>
              <th>Promoción</th>
              <th>Por clasificar</th>
            </tr>
          </thead>
          <tbody>
            {sizes
              .filter((s) => o.quantities[s] > 0)
              .map((s) => (
                <tr key={s}>
                  <th>Talla {s}</th>
                  <td>{o.quantities[s]}</td>
                  {[
                    [good, setGood, 'Aptas'],
                    [repair, setRepair, 'Corrección'],
                    [promotion, setPromotion, 'Promoción'],
                  ].map(([v, set, label]) => (
                    <td key={label}>
                      <input
                        aria-label={`${label} talla ${s}`}
                        type="number"
                        min="0"
                        max={o.quantities[s]}
                        step="1"
                        value={v[s]}
                        onChange={(e) => set({ ...v, [s]: Number(e.target.value) })}
                      />
                    </td>
                  ))}
                  <td>{o.quantities[s] - good[s] - repair[s] - promotion[s]}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div className="production-actions">
        <button
          className="wk-btn"
          onClick={() => {
            setGood({ ...curve(), ...o.quantities });
            setRepair(curve());
            setPromotion(curve());
            setVerified(false);
          }}
        >
          Cargar todas como aptas
        </button>
        <label className="packing-check">
          <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
          Conté y revisé estas prendas
        </label>
        <button
          className="wk-btn primary"
          disabled={!valid || !verified}
          onClick={() =>
            send(
              'PROD_RECEIVE',
              { cutId: c.id, assignmentId: a.id, outputId: o.id, good, repair, promotion, verified },
              'Recepción registrada. Solo las prendas aptas ingresaron al inventario.',
            )
          }
        >
          Registrar recepción
        </button>
      </div>
      <p className="wk-caption">
        Las tres categorías deben sumar exactamente lo recibido por talla. La recepción se registra una sola vez.
      </p>
    </section>
  );
}

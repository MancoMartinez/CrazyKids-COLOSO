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
  ratesPending,
  payStatus,
  paymentsOf,
  reachedTintoreria,
  canPay,
  satelliteControl,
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
import Supplies from './Supplies.jsx';
import { SupplyChecklist } from './SupplyPlan.jsx';
import { VoidWithKey } from './OrderExtras.jsx';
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
export default function Production({ ops, send, go, section, id, money: seesMoney = false, user }) {
  const p = ops.production,
    [creating, setCreating] = useState(false),
    [kind, setKind] = useState('Principales'),
    [station, setStation] = useState('Todas'),
    [needs, setNeeds] = useState('Todas'),
    [search, setSearch] = useState(''),
    [limit, setLimit] = useState(60);
  if (section === 'satellites' || section === 'maquila')
    return (
      <Providers
        key={section}
        ops={ops}
        send={send}
        go={go}
        maquila={section === 'maquila'}
        seesMoney={seesMoney}
        user={user}
      />
    );
  if (section === 'program') return <ProgramBoard ops={ops} send={send} go={go} />;
  if (section === 'stations') return <StationsBoard ops={ops} send={send} go={go} />;
  if (section === 'finishing') return <FinishingQueue ops={ops} send={send} go={go} />;
  if (section === 'supplies') return <Supplies ops={ops} send={send} seesMoney={seesMoney} />;
  const cut = p.cuts.find((c) => c.id === id);
  if (id)
    return cut ? (
      <CutDetail key={cut.id} cut={cut} p={p} send={send} go={go} />
    ) : (
      <Empty title="Corte no encontrado">Regresa a Control de cortes.</Empty>
    );
  const term = search.trim().toLowerCase(),
    real = p.cuts.filter((c) => c.source === 'excel').length;
  const cuts = p.cuts
    .filter(
      (c) =>
        inKind(c, kind) &&
        (station === 'Todas' || cutStations(c).includes(station)) &&
        (needs === 'Todas' || (needs === 'tintoreria' ? c.route?.tintoreria === true : !!c.route?.[needs])) &&
        (!term ||
          `${cutNumber(c)} ${c.name || ''} ${c.base} ${c.code || ''} ${c.assignments.map((a) => providerName(p, a)).join(' ')} ${c.sheet?.sat || ''}`
            .toLowerCase()
            .includes(term)),
    )
    .sort((a, b) => (a.source === 'excel') - (b.source === 'excel') || Number(b.number || 0) - Number(a.number || 0));
  return (
    <>
      <PageHead
        title="Corte y producción"
        description="Sigue cada corte desde el trazo hasta Bodega: estaciones, satélite, tintorería y terminación."
      >
        <button className="wk-btn primary" onClick={() => setCreating(!creating)}>
          <Plus size={18} />
          Registrar corte
        </button>
      </PageHead>
      <ol className="production-route">
        {['Trazo y corte', 'Láser', 'Bordado', 'Estampado', 'Satélite', 'Tintorería', 'Terminación', 'Bodega'].map(
          (s, i) => (
            <li key={s}>
              <b>{i + 1}</b>
              {s}
            </li>
          ),
        )}
      </ol>
      <div className="wk-practice">
        <div>
          <strong>Corte 28 · ejemplo · 150 prendas, dos referencias finales</strong>
          <p>
            Abre Terminación para distribuir 100 prendas en J2530 y 50 en J20901. Los acabados definen la referencia
            final.
          </p>
        </div>
        <button className="wk-btn" onClick={() => go('cuts/28')}>
          Abrir corte 28 <ArrowRight size={16} />
        </button>
      </div>
      {creating && <NewCut send={send} close={() => setCreating(false)} go={go} />}
      <div className="wk-toolbar">
        <label>
          Buscar
          <input
            placeholder="Número, prenda, código o satélite"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(60);
            }}
          />
        </label>
        <label>
          Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Estación
          <select value={station} onChange={(e) => setStation(e.target.value)}>
            <option>Todas</option>
            {boardStations.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lleva
          <select value={needs} onChange={(e) => setNeeds(e.target.value)}>
            <option>Todas</option>
            <option value="laser">Corte láser</option>
            <option value="bordado">Bordado</option>
            <option value="estampado">Estampado</option>
            <option value="tintoreria">Tintorería</option>
          </select>
        </label>
        <span>
          {cuts.length} cortes · {real} cargados de CORTES y SEGUIMIENTO 2026
        </span>
      </div>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Corte</th>
              <th>Prenda</th>
              <th>Prendas</th>
              <th>Ruta</th>
              <th>Dónde está</th>
              <th>Responsables</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cuts.slice(0, limit).map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{cutTitle(c)}</strong>
                  <small>{c.date ? fmt(c.date) : c.origin}</small>
                </td>
                <td>
                  {c.name || c.base}
                  <small>
                    {c.source === 'excel'
                      ? `${c.base || 'sin base'} → ${c.code || 'sin código final'}`
                      : c.code || 'Referencia por definir'}
                  </small>
                </td>
                <td>
                  {count(c)}
                  {!c.companion && !c.closed && <small>{unassigned(c)} sin asignar</small>}
                </td>
                <td>{c.companion ? <Tag>{c.kind}</Tag> : <RouteChips c={c} />}</td>
                <td>
                  {cutLocations(c).map((s) => (
                    <Tag key={s}>{s}</Tag>
                  ))}
                </td>
                <td>
                  {c.assignments.length
                    ? c.assignments.map((a) => (
                        <small key={a.id}>
                          {providerName(p, a)} · {count(a)}
                        </small>
                      ))
                    : c.sheet?.sat || 'Por asignar'}
                </td>
                <td>
                  <button className="wk-btn" onClick={() => go(`cuts/${c.id}`)}>
                    Abrir corte
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cuts.length > limit && (
        <button className="wk-btn" onClick={() => setLimit(limit + 120)}>
          Mostrar más · {cuts.length - limit} restantes
        </button>
      )}
      {!cuts.length && <Empty title="Sin cortes">Cambia la búsqueda o los filtros.</Empty>}
    </>
  );
}
function Tag({ children }) {
  return (
    <span
      className={`prod-tag ${['Terminado', 'Aptas', 'Recepción completa', 'Cuenta preparada'].includes(children) ? 'complete' : ['Corrección', 'Promoción', 'Maquila externa'].includes(children) ? 'attention' : ''}`}
    >
      {children}
    </span>
  );
}
function QuantityFields({ value, onChange, label = 'Prendas', only = sizes }) {
  return (
    <div className="sales-sizes">
      {only.map((s) => (
        <label key={s}>
          Talla {s}
          <input
            aria-label={`${label} talla ${s}`}
            type="number"
            min="0"
            max="100000"
            step="1"
            value={value[s] || 0}
            onChange={(e) => onChange({ ...value, [s]: Number(e.target.value) })}
          />
        </label>
      ))}
    </div>
  );
}
function NewCut({ send, close, go, program }) {
  const [id, setId] = useState(''),
    [base, setBase] = useState(program?.description || ''),
    [code, setCode] = useState(program?.photoCode || ''),
    [origin, setOrigin] = useState('CK'),
    [quantities, setQuantities] = useState(program ? { ...curve(), ...program.quantities } : curve()),
    [route, setRoute] = useState({ laser: false, bordado: false, estampado: false, tintoreria: null, termo: false });
  return (
    <form
      className="production-panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          send(
            'PROD_CREATE',
            { cutId: id, base, code, origin, quantities, route, programId: program?.id },
            program ? `Corte registrado desde ${program.id}.` : 'Corte registrado.',
          )
        ) {
          close();
          go(`cuts/${id.trim()}`);
        }
      }}
    >
      <h2>{program ? `Pasar a corte · ${program.id} · ${program.description}` : 'Registrar corte'}</h2>
      {program && (
        <p className="wk-caption">
          Programado por René para el {fmt(program.date)}
          {program.fabric ? ` · tela ${program.fabric}` : ''}. Revisa las tallas y elige las estaciones.
        </p>
      )}
      <div className="wk-form-grid">
        <label>
          Número de corte
          <input required maxLength={200} value={id} onChange={(e) => setId(e.target.value)} />
        </label>
        <label>
          Base / descripción
          <input required maxLength={200} value={base} onChange={(e) => setBase(e.target.value)} />
        </label>
        <label>
          Código final (si ya existe)
          <input maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <label>
          Origen
          <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
            <option>CK</option>
            <option>Maquila externa</option>
          </select>
        </label>
      </div>
      <fieldset className="route-form">
        <legend>Estaciones que lleva este corte</legend>
        {[
          ['laser', 'Corte láser'],
          ['bordado', 'Bordado'],
          ['estampado', 'Estampado'],
          ['termo', 'Termofijado en terminación'],
        ].map(([k, l]) => (
          <label key={k} className="packing-check">
            <input type="checkbox" checked={route[k]} onChange={(e) => setRoute({ ...route, [k]: e.target.checked })} />
            {l}
          </label>
        ))}
        <label>
          Tintorería
          <select
            value={route.tintoreria == null ? '' : route.tintoreria ? 'si' : 'no'}
            onChange={(e) => setRoute({ ...route, tintoreria: e.target.value === '' ? null : e.target.value === 'si' })}
          >
            <option value="">Por definir</option>
            <option value="si">Sí lleva</option>
            <option value="no">No lleva</option>
          </select>
        </label>
      </fieldset>
      <p>
        {origin === 'CK'
          ? 'Inicia en Trazo. La referencia final se define en terminación.'
          : 'Trabajo contratado fuera de CK. Se asigna a un proveedor de maquila; no pasa por corte interno.'}
      </p>
      <QuantityFields value={quantities} onChange={setQuantities} />
      <div className="production-actions">
        <button className="wk-btn primary">Guardar corte · {sum(quantities)} prendas</button>
        <button type="button" className="wk-btn" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
function CutDetail({ cut: c, p, send, go }) {
  const remaining = Object.fromEntries(
      sizes.map((s) => [s, q(c.quantities, s) - c.assignments.reduce((n, a) => n + q(a.quantities, s), 0)]),
    ),
    left = sum(remaining),
    cols = used(c);
  const [providerId, setProvider] = useState(''),
    [quantities, setQuantities] = useState(curve());
  const parent = c.parent && p.cuts.find((x) => x.id === c.parent),
    children = p.cuts.filter((x) => x.parent === c.id),
    ready = preDone(c),
    real = c.source === 'excel';
  const info = real && (
    <div className="production-panel">
      <h2>Datos del corte</h2>
      <dl className="production-provider-data">
        <div>
          <dt>Fecha</dt>
          <dd>{fmt(c.date)}</dd>
        </div>
        <div>
          <dt>Base → código final</dt>
          <dd>
            {c.base || '—'} → {c.code || '—'}
          </dd>
        </div>
        <div>
          <dt>Tela</dt>
          <dd>{c.fabric || '—'}</dd>
        </div>
        <div>
          <dt>Consumo</dt>
          <dd>
            {c.used ? `${c.used} ${c.unit.toLowerCase()}` : '—'}
            {c.avg ? ` · ${c.avg} por prenda` : ''}
          </dd>
        </div>
        <div>
          <dt>Tendidos</dt>
          <dd>{c.layers || '—'}</dd>
        </div>
        <div>
          <dt>Cortado por</dt>
          <dd>{c.cutter || '—'}</dd>
        </div>
      </dl>
      {parent && (
        <p>
          {c.kind} del{' '}
          <button className="wk-text-button" onClick={() => go(`cuts/${parent.id}`)}>
            {cutTitle(parent)} · {parent.name}
          </button>
        </p>
      )}
      {c.parent && !parent && (
        <p>
          {c.kind} del corte {c.parent.slice(3)}.
        </p>
      )}
      {children.length > 0 && (
        <p>
          Cortes que lo acompañan:{' '}
          {children.map((x) => (
            <button key={x.id} className="wk-text-button" onClick={() => go(`cuts/${x.id}`)}>
              {cutNumber(x)} · {x.kind.toLowerCase()}{' '}
            </button>
          ))}
        </p>
      )}
      {c.sheet?.estado && (
        <p>
          Estado en el Excel: <strong>{c.sheet.estado}</strong>
        </p>
      )}
      <p className="wk-caption">Cargado de CORTES 2026 y SEGUIMIENTO 2026, tal como está en el Excel.</p>
    </div>
  );
  if (c.companion)
    return (
      <>
        <Back onClick={() => go('cuts')}>Volver a cortes</Back>
        <PageHead title={cutTitle(c)} description={`${c.name} · ${count(c)} prendas`}>
          <Tag>{c.kind}</Tag>
        </PageHead>
        {info}
        <div className="production-panel">
          <h2>Cantidades</h2>
          <CurveTable rows={[{ label: 'Total del corte', quantities: c.quantities }]} />
          <p>
            Este corte viaja con su corte principal y no tiene ruta propia.
            {c.sheet?.sat &&
              ` Satélite en el Excel: ${c.sheet.sat}${c.sheet.track?.remOut ? ` · remisión ${c.sheet.track.remOut}` : ''}.`}
          </p>
        </div>
      </>
    );
  return (
    <>
      <Back onClick={() => go('cuts')}>Volver a cortes</Back>
      <PageHead title={cutTitle(c)} description={`${c.name || c.base} · ${c.origin} · ${count(c)} prendas`}>
        {cutLocations(c).map((s) => (
          <Tag key={s}>{!c.route && c.assignments.length && left > 0 ? 'Asignación parcial' : s}</Tag>
        ))}
      </PageHead>
      {info}
      <RoutePanel key={JSON.stringify(c.route)} c={c} send={send} />
      <div className="production-panel">
        <h2>Cantidades del corte</h2>
        <div className="assignment-next">
          <strong>
            Siguiente paso ·{' '}
            {c.stage === 'Trazo'
              ? 'Área de trazo'
              : c.stage === 'Corte'
                ? 'Área de corte'
                : c.closed
                  ? 'Bodega'
                  : !ready
                    ? 'Estaciones previas'
                    : left > 0
                      ? 'Coordinación de producción'
                      : 'Responsables de las asignaciones'}
          </strong>
          <p>
            {c.stage === 'Trazo'
              ? 'Revisar y aprobar el trazo para iniciar el corte.'
              : c.stage === 'Corte'
                ? 'Confirmar que las prendas ya se cortaron.'
                : c.closed
                  ? 'Registrado en bodega según SEGUIMIENTO 2026.'
                  : !ready
                    ? 'Completar las estaciones previas antes de asignar a satélite.'
                    : left > 0
                      ? `Asignar ${left} prendas pendientes a un responsable.`
                      : 'Consultar abajo la etapa y el siguiente responsable de cada asignación.'}
          </p>
        </div>
        <CurveTable
          rows={[
            { label: 'Total del corte', quantities: c.quantities },
            { label: 'Sin asignar', quantities: remaining },
          ]}
        />
        {c.origin === 'CK' && ['Trazo', 'Corte'].includes(c.stage) && (
          <button
            className="wk-btn primary"
            onClick={() => send('PROD_ADVANCE', { cutId: c.id }, 'Etapa del corte actualizada.')}
          >
            {c.stage === 'Trazo' ? 'Aprobar trazo y pasar a corte' : 'Confirmar que ya se cortó'}{' '}
            <ArrowRight size={18} />
          </button>
        )}
        {c.stage === 'Cortado' && left > 0 && !c.closed && ready && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (send('PROD_ASSIGN', { cutId: c.id, providerId, quantities }, 'Asignación registrada.'))
                setQuantities(curve());
            }}
          >
            <h3>Asignar prendas a {c.origin === 'CK' ? 'satélite' : 'maquila externa'}</h3>
            <label>
              Responsable
              <select required value={providerId} onChange={(e) => setProvider(e.target.value)}>
                <option value="">Selecciona proveedor</option>
                {p.providers
                  .filter((x) => x.type === (c.origin === 'CK' ? 'Satélite' : 'Maquila externa'))
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <QuantityFields value={quantities} onChange={setQuantities} label="Asignar" only={cols} />
            <div className="production-actions">
              <button type="button" className="wk-btn" onClick={() => setQuantities({ ...curve(), ...remaining })}>
                Cargar saldo sin asignar
              </button>
              <button
                className="wk-btn primary"
                disabled={
                  !providerId ||
                  !sum(quantities) ||
                  sizes.some((s) => q(quantities, s) < 0 || q(quantities, s) > remaining[s])
                }
              >
                Asignar {sum(quantities)} prendas
              </button>
            </div>
          </form>
        )}
      </div>
      <PreStationsPanel c={c} p={p} send={send} />
      <SupplyChecklist cut={c} send={send} />
      <h2 className="wk-subheading">Asignaciones y terminación</h2>
      {!c.assignments.length && (
        <Empty title="Sin asignaciones">
          {c.closed
            ? 'Corte sin satélite en el Excel.'
            : 'Confirma el corte, completa las estaciones previas y asigna las cantidades a un responsable.'}
        </Empty>
      )}
      {c.assignments.map((a) => {
        const steps = c.route
            ? [
                'Satélite',
                ...(c.route.tintoreria === false ? [] : ['Tintorería']),
                'Fábrica',
                'Terminación',
                'Terminado',
              ]
            : productionStages.slice(3),
          names = {
            Fábrica: c.route ? 'Terminación · recepción y labores' : 'Fábrica',
            Terminación: c.route ? 'Referencias finales' : 'Terminación',
            Terminado: c.route ? 'Bodega' : 'Terminado',
          },
          at = a.stage === 'En bodega' ? steps.length : steps.indexOf(a.stage);
        return (
          <section className="production-panel" key={a.id}>
            <div className="wk-section-head">
              <div>
                <h2>{providerName(p, a)}</h2>
                <p>
                  {a.id} · {count(a)} prendas · {c.origin === 'CK' ? 'Satélite de confección' : 'Maquila contratada'}
                </p>
              </div>
              <Tag>{assignmentStatus(a, c).label}</Tag>
            </div>
            <AssignmentNext a={a} c={c} />
            <ol className="production-route">
              {steps.map((s, i) => (
                <li key={s} className={i === at ? 'current' : i < at ? 'done' : ''}>
                  {i < at && <Check size={14} />} {names[s] || s}
                  {s === 'Tintorería' && c.route?.tintoreria == null && ' (por definir)'}
                </li>
              ))}
            </ol>
            {c.route && <TrackPanel key={JSON.stringify(a.track)} c={c} a={a} send={send} />}
            {['Satélite', 'Tintorería'].includes(a.stage) || (!c.route && a.stage === 'Fábrica') ? (
              <div className="production-actions">
                <p>
                  {c.route && a.stage === 'Satélite' && c.route.tintoreria == null
                    ? 'Define en la ruta si este corte lleva tintorería. Sin ese dato no puede avanzar.'
                    : 'Confirma esta etapa cuando las prendas estén listas para el siguiente responsable.'}
                </p>
                <button
                  className="wk-btn primary"
                  disabled={!!c.route && a.stage === 'Satélite' && c.route.tintoreria == null}
                  onClick={() =>
                    send(
                      'PROD_ADVANCE',
                      { cutId: c.id, assignmentId: a.id },
                      'Asignación enviada a la siguiente etapa.',
                    )
                  }
                >
                  Completar {a.stage} <ArrowRight size={18} />
                </button>
              </div>
            ) : null}
            {c.route && a.stage === 'Fábrica' && (
              <FinishingFloor
                key={a.id + (a.finishing?.floorAt || a.finishing?.receivedAt || '')}
                c={c}
                a={a}
                p={p}
                send={send}
              />
            )}
            {a.stage === 'Terminación' && <Finishing key={a.id} a={a} c={c} p={p} send={send} />}
            {!!a.outputs.length && (
              <>
                <CurveTable
                  rows={a.outputs.map((o) => ({
                    label: `${o.ref} · ${o.color} · ${o.finish}`,
                    quantities: o.quantities,
                  }))}
                />
                <p>Terminación registrada. Bodega recibe cada referencia y separa aptas, corrección y promoción.</p>
              </>
            )}
          </section>
        );
      })}
      {(c.route || real) && <CutSummary c={c} p={p} />}
      <details className="wk-history">
        <summary>Historial del corte · {c.history.length} movimientos</summary>
        {c.history.map((h, i) => (
          <p key={i}>{h}</p>
        ))}
      </details>
    </>
  );
}
function Finishing({ a, c, p, send }) {
  const provider = p.providers.find((x) => x.id === a.providerId),
    free = !!c.route,
    cols = sizes.filter((s) => q(a.quantities, s) > 0),
    // Producción no ve tarifas (reunión del 12 nov): la tarifa que falte la fija Administración antes de la cuenta.
    needsRate = () => false;
  const blank = () => ({ ref: free ? c.code || '' : 'J2530', color: '', finish: '', rate: '', quantities: curve() });
  const [rows, setRows] = useState([blank()]);
  const update = (i, patch) => setRows(rows.map((r, j) => (i === j ? { ...r, ...patch } : r)));
  const totals = Object.fromEntries(sizes.map((s) => [s, rows.reduce((n, r) => n + q(r.quantities, s), 0)]));
  const valid =
    rows.every(
      (r) =>
        r.ref.trim() &&
        r.color.trim() &&
        r.finish.trim() &&
        sum(r.quantities) > 0 &&
        (!needsRate(r) || Number(r.rate) > 0) &&
        sizes.every((s) => Number.isSafeInteger(q(r.quantities, s)) && q(r.quantities, s) >= 0),
    ) && sizes.every((s) => totals[s] === q(a.quantities, s));
  return (
    <div>
      <h3>Definir referencias finales</h3>
      <p>Distribuye las prendas por acabado y color. La suma debe coincidir con la asignación en cada talla.</p>
      {free && (
        <button
          className="wk-btn"
          onClick={() => setRows([{ ...rows[0], quantities: { ...curve(), ...a.quantities } }])}
        >
          Cargar todo en una sola referencia{c.code && ` · ${c.code}`}
        </button>
      )}
      {free && !Object.keys(provider?.rates || {}).length && (
        <p className="wk-caption">La tarifa de cada referencia la fija Administración antes de preparar la cuenta.</p>
      )}
      {c.id === '28' && a.quantities['4'] === 50 && a.quantities['6'] === 50 && a.quantities['8'] === 50 && (
        <button
          className="wk-btn"
          onClick={() =>
            setRows([
              { ref: 'J2530', color: 'Azul', finish: 'Bordado', quantities: { ...curve(), 4: 50, 6: 50 } },
              { ref: 'J20901', color: 'Rosa', finish: 'Aplique', quantities: { ...curve(), 8: 50 } },
            ])
          }
        >
          Cargar ejemplo · J2530: 100 / J20901: 50
        </button>
      )}
      {rows.map((r, i) => (
        <div className="production-output" key={i}>
          <div className="wk-form-grid">
            <label>
              Referencia final
              {free ? (
                <>
                  <input
                    list="ck-final-refs"
                    maxLength={30}
                    value={r.ref}
                    onChange={(e) => update(i, { ref: e.target.value })}
                  />
                  <datalist id="ck-final-refs">
                    {[c.code, ...productionRefs].filter(Boolean).map((ref) => (
                      <option key={ref} value={ref} />
                    ))}
                  </datalist>
                </>
              ) : (
                <select value={r.ref} onChange={(e) => update(i, { ref: e.target.value })}>
                  {productionRefs.map((ref) => (
                    <option key={ref}>{ref}</option>
                  ))}
                </select>
              )}
            </label>
            <label>
              Color
              <input maxLength={200} value={r.color} onChange={(e) => update(i, { color: e.target.value })} />
            </label>
            <label>
              Acabado / adorno
              <input maxLength={200} value={r.finish} onChange={(e) => update(i, { finish: e.target.value })} />
            </label>
            {needsRate(r) && (
              <label>
                Tarifa por prenda · COP
                <input
                  type="number"
                  min="1"
                  max="10000000"
                  step="1"
                  value={r.rate}
                  onChange={(e) => update(i, { rate: e.target.value })}
                />
              </label>
            )}
          </div>
          <QuantityFields
            value={r.quantities}
            onChange={(v) => update(i, { quantities: v })}
            label={`${r.ref} terminadas`}
            only={cols}
          />
          <button
            className="wk-text-button"
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
            disabled={rows.length === 1}
          >
            Quitar referencia
          </button>
        </div>
      ))}
      <CurveTable
        rows={[
          { label: 'Asignadas', quantities: a.quantities },
          { label: 'Distribuidas', quantities: totals },
          {
            label: 'Por distribuir',
            quantities: Object.fromEntries(sizes.map((s) => [s, q(a.quantities, s) - totals[s]])),
          },
        ]}
      />
      <div className="production-actions">
        <button className="wk-btn" onClick={() => setRows([...rows, blank()])}>
          <Plus size={16} />
          Otra referencia / color
        </button>
        <button
          className="wk-btn primary"
          disabled={!valid}
          onClick={() =>
            send(
              'PROD_FINISH',
              {
                cutId: c.id,
                assignmentId: a.id,
                outputs: rows.map((r) => ({ ...r, ref: r.ref.trim(), rate: Number(r.rate) || undefined })),
              },
              'Terminación completa. Referencias disponibles para recibir en Bodega.',
            )
          }
        >
          Confirmar terminación
        </button>
      </div>
      {!valid && (
        <p className="wk-caption">Completa colores y acabados, y distribuye exactamente las prendas de cada talla.</p>
      )}
    </div>
  );
}
function Providers({ ops, send, go, maquila, seesMoney, user }) {
  const p = ops.production,
    type = maquila ? 'Maquila externa' : 'Satélite';
  const [editing, setEditing] = useState(null),
    [selected, setSelected] = useState('');
  const providers = p.providers.filter((x) => x.type === type),
    provider = providers.find((x) => x.id === selected) || providers[0];
  const assignments = provider
    ? p.cuts.flatMap((c) => c.assignments.filter((a) => a.providerId === provider.id).map((a) => ({ c, a })))
    : [];
  return (
    <>
      <PageHead
        title={maquila ? 'Maquila externa' : 'Satélites'}
        description={
          seesMoney
            ? 'Tarifas, cuentas de cobro y pagos de cada taller. Con tintorería: 70 % al entregar a tintorería y 30 % al entregar los arreglos. Sin tintorería: la cuenta completa.'
            : maquila
              ? 'Contratistas que producen fuera de CK. Sus trabajos se registran por separado; tarifas y cuentas las maneja Administración.'
              : 'Datos y seguimiento de las asignaciones de cada taller. Tarifas y cuentas las maneja Administración.'
        }
      >
        <button
          className="wk-btn"
          onClick={() =>
            setEditing({
              name: '',
              type,
              document: '',
              phone: '',
              address: '',
              rates: Object.fromEntries(productionRefs.map((r) => [r, 3500])),
            })
          }
        >
          Registrar proveedor
        </button>
      </PageHead>
      {providers.length > 8 ? (
        <div className="wk-toolbar">
          <label>
            Proveedor
            <select
              value={provider?.id}
              onChange={(e) => {
                setSelected(e.target.value);
                setEditing(null);
              }}
            >
              {providers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.source === 'excel' ? '' : ' · ejemplo'}
                </option>
              ))}
            </select>
          </label>
          <span>{providers.filter((v) => v.source === 'excel').length} satélites cargados de SEGUIMIENTO 2026</span>
        </div>
      ) : (
        <nav className="reference-tabs">
          {providers.map((v) => (
            <button
              key={v.id}
              aria-pressed={v.id === provider?.id}
              onClick={() => {
                setSelected(v.id);
                setEditing(null);
              }}
            >
              <strong>{v.name}</strong>
              <span>{v.type}</span>
            </button>
          ))}
        </nav>
      )}
      {!maquila && <SatelliteControl p={p} pick={(id) => setSelected(id)} />}
      {editing && (
        <ProviderForm
          key={editing.id || 'new'}
          value={editing}
          send={send}
          close={() => setEditing(null)}
          seesMoney={seesMoney}
        />
      )}
      {provider && (
        <>
          <section className="production-panel">
            <div className="wk-section-head">
              <h2>{provider.name}</h2>
              <button className="wk-btn" onClick={() => setEditing(provider)}>
                {seesMoney ? 'Editar datos y tarifas' : 'Editar datos'}
              </button>
            </div>
            <dl className="production-provider-data">
              <div>
                <dt>Identificación</dt>
                <dd>{provider.document || 'Pendiente de registrar'}</dd>
              </div>
              <div>
                <dt>Teléfono</dt>
                <dd>{provider.phone || 'Pendiente'}</dd>
              </div>
              <div>
                <dt>Dirección</dt>
                <dd>{provider.address || 'Pendiente'}</dd>
              </div>
            </dl>
            {seesMoney && (
              <div className="wk-table-wrap">
                <table className="wk-table">
                  <thead>
                    <tr>
                      <th>Referencia</th>
                      <th>Tarifa por prenda · COP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(provider.rates).map(([r, n]) => (
                      <tr key={r}>
                        <td>{r}</td>
                        <td>{money(n)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {seesMoney && (
              <p className="wk-caption">
                {provider.source === 'excel'
                  ? 'Sin tarifas por referencia. La tarifa se fija aquí al definirse las referencias finales.'
                  : 'Tarifas de muestra.'}{' '}
                Cada terminación conserva la tarifa vigente al confirmarse.
              </p>
            )}
            {seesMoney && !!provider.priceList?.length && (
              <>
                <h3>Tarifas por tipo de prenda · SEGUIMIENTO 2026</h3>
                <div className="wk-table-wrap">
                  <table className="wk-table">
                    <thead>
                      <tr>
                        <th>Prenda</th>
                        <th>Precio · COP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {provider.priceList.map(([item, price], i) => (
                        <tr key={i}>
                          <td>{item}</td>
                          <td>{money(price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
          <h2 className="wk-subheading">Trabajos a cargo de {provider.name}</h2>
          {assignments.length > 25 && (
            <p className="wk-caption">
              Se muestran 25 de {assignments.length} trabajos. Busca los demás por satélite en Control de cortes.
            </p>
          )}
          {assignments.slice(0, 25).map(({ c, a }) => (
            <section className="production-panel" key={a.id}>
              <div className="wk-section-head">
                <div>
                  <h3>
                    {cutTitle(c)} · {c.name || a.id}
                  </h3>
                  <p>
                    {count(a)} prendas ·{' '}
                    {a.outputs.map((o) => o.ref).join(', ') || 'Referencias por definir en terminación'}
                  </p>
                </div>
                <div>
                  <Tag>{assignmentStatus(a, c).label}</Tag> <Tag>{payStatus(a, c).label}</Tag>{' '}
                  <button className="wk-btn" onClick={() => go(`cuts/${c.id}`)}>
                    Abrir corte
                  </button>
                </div>
              </div>
              <AssignmentNext a={a} c={c} />
              {a.outputs.map((o) => (
                <p key={o.id}>
                  <strong>
                    {o.ref} · {sum(o.quantities)} prendas
                  </strong>{' '}
                  —{' '}
                  {o.receipt
                    ? `${sum(o.receipt.good)} aptas · ${sum(o.receipt.repair)} en corrección · ${sum(o.receipt.promotion)} en promoción`
                    : 'Pendiente de recepción'}
                </p>
              ))}
              {!seesMoney ? (
                <p className="wk-caption">Tarifa, cuenta y pago: los maneja Administración.</p>
              ) : a.bill ? (
                <>
                  <p>
                    {money(a.bill.total)} · {payStatus(a, c).label.toLowerCase()}
                  </p>
                  <PrintButton document={<ProductionBill bill={a.bill} />} />
                  <details>
                    <summary>Ver cuenta de cobro</summary>
                    <ProductionBill bill={a.bill} />
                  </details>
                </>
              ) : (
                <>
                  <p>
                    <strong>
                      {a.outputs.length ? money(assignmentAmount(a)) : 'Valor pendiente de referencias finales'}
                    </strong>
                  </p>
                  <PendingRates a={a} c={c} send={send} canPay={canPay(user?.id)} />
                  <BillButton
                    a={a}
                    c={c}
                    provider={provider}
                    send={send}
                    disabled={!canPay(user?.id) || ratesPending(a)}
                  />
                  <p className="wk-caption">
                    {!payable(a)
                      ? assignmentStatus(a, c).next
                      : ratesPending(a)
                        ? 'Fija la tarifa de cada referencia para preparar la cuenta.'
                        : !provider.document
                          ? 'Registra la identificación del proveedor para preparar el documento.'
                          : 'Asignación recibida y corregida. Lista para preparar la cuenta.'}
                  </p>
                </>
              )}
              {seesMoney && <SatellitePayments a={a} c={c} send={send} canPay={canPay(user?.id)} />}
            </section>
          ))}
          {!assignments.length && (
            <Empty title="Sin trabajos asignados">Asigna un corte a este proveedor desde Control de cortes.</Empty>
          )}
        </>
      )}
    </>
  );
}
function ProviderForm({ value, send, close, seesMoney }) {
  const [v, set] = useState(value);
  return (
    <form
      className="production-panel"
      onSubmit={(e) => {
        e.preventDefault();
        if (send('PROD_PROVIDER', { provider: v }, 'Datos y tarifas guardados.')) close();
      }}
    >
      <h2>Datos de {v.type.toLowerCase()}</h2>
      <div className="wk-form-grid">
        {[
          ['name', 'Nombre'],
          ['document', 'Identificación'],
          ['phone', 'Teléfono'],
          ['address', 'Dirección'],
        ].map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              maxLength={200}
              required={k === 'name'}
              value={v[k]}
              onChange={(e) => set({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
        {(!seesMoney || (v.source === 'excel' && !Object.keys(v.rates).length) ? [] : productionRefs).map((ref) => (
          <label key={ref}>
            Tarifa {ref} · COP
            <input
              type="number"
              min="0"
              max="10000000"
              step="1"
              value={v.rates[ref] || ''}
              onChange={(e) => set({ ...v, rates: { ...v.rates, [ref]: Number(e.target.value) } })}
            />
          </label>
        ))}
      </div>
      <div className="production-actions">
        <button className="wk-btn primary">Guardar proveedor</button>
        <button type="button" className="wk-btn" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

// Tarifas que Producción dejó pendientes al definir referencias finales. Las fija Administración (Yazmín o Martha).
function PendingRates({ a, c, send, canPay }) {
  const pending = a.outputs.filter((o) => !o.rate);
  const [rates, setRates] = useState({});
  if (!pending.length) return null;
  return (
    <div className="pay-box">
      <strong>Tarifa por fijar</strong>
      {pending.map((o) => (
        <div className="pay-row" key={o.id}>
          <span>
            {o.ref} · {o.color} · {sum(o.quantities)} prendas
          </span>
          <label>
            Tarifa por prenda · COP
            <input
              type="number"
              min="1"
              step="1"
              disabled={!canPay}
              value={rates[o.id] || ''}
              onChange={(e) => setRates({ ...rates, [o.id]: e.target.value })}
            />
          </label>
          <button
            className="wk-btn"
            disabled={!canPay || !(Number(rates[o.id]) > 0)}
            onClick={() =>
              send(
                'PROD_RATE',
                { cutId: c.id, assignmentId: a.id, outputId: o.id, rate: Number(rates[o.id]) },
                `Tarifa de ${o.ref} fijada.`,
              )
            }
          >
            Fijar tarifa
          </button>
        </div>
      ))}
      {!canPay && <p className="wk-caption">Solo consulta: las tarifas las fijan Yazmín o Martha.</p>}
    </div>
  );
}

const PART = { anticipo: 'Anticipo 70 %', saldo: 'Saldo 30 %', total: 'Pago total' };
// Pagos al satélite: con tintorería, 70 % al entregar a tintorería (sobre la tarifa acordada) y 30 % al entregar los
// arreglos (lo que falta de la cuenta). Sin tintorería, la cuenta completa. Reunión del 12 de noviembre.
function SatellitePayments({ a, c, send, canPay }) {
  const [rate, setRate] = useState(''),
    [notes, setNotes] = useState('');
  const pays = paymentsOf(a),
    advance = pays.find((x) => x.part === 'anticipo'),
    closed = pays.some((x) => x.part === 'saldo' || x.part === 'total'),
    dyed = c.route?.tintoreria === true,
    canAdvance = dyed && !advance && !a.bill && reachedTintoreria(a),
    estimate = Math.round(sum(a.quantities) * (Number(rate) || 0) * 0.7),
    due = a.bill ? Math.max(0, a.bill.total - (advance?.amount || 0)) : 0;
  return (
    <div className="pay-box">
      <div className="pay-head">
        <strong>Pagos al satélite</strong>
        <span className={`wk-status ${payStatus(a, c).tone}`}>{payStatus(a, c).label}</span>
      </div>
      <p className="wk-caption">
        {dyed
          ? 'Lleva tintorería: 70 % al entregar a tintorería y 30 % al entregar los arreglos.'
          : c.route?.tintoreria == null && c.route
            ? 'Tintorería por definir. Sin tintorería se paga la cuenta completa.'
            : 'Sin tintorería: se paga la cuenta completa al prepararla.'}
      </p>
      {(a.payments || []).length > 0 && (
        <ol className="pay-list">
          {a.payments.map((x) => (
            <li key={x.id} className={x.voided ? 'voided' : ''}>
              <strong>{PART[x.part]}</strong> · {money(x.amount)} · {fmt(x.date.slice(0, 10))} · {x.by}
              {x.notes && <small> · {x.notes}</small>}
              {x.voided ? (
                <small> · Anulado: {x.voided.reason}</small>
              ) : (
                canPay && (
                  <VoidWithKey
                    onConfirm={(authKey, reason) =>
                      send(
                        'PROD_PAY_VOID',
                        { cutId: c.id, assignmentId: a.id, paymentId: x.id, authKey, reason },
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
      {canAdvance && (
        <div className="pay-row">
          <label>
            Tarifa acordada por prenda · COP
            <input
              type="number"
              min="1"
              step="1"
              disabled={!canPay}
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </label>
          <span>
            {sum(a.quantities)} prendas · anticipo <strong>{money(estimate)}</strong>
          </span>
          <button
            className="wk-btn primary"
            disabled={!canPay || !(Number(rate) > 0)}
            onClick={() =>
              send(
                'PROD_PAY',
                { cutId: c.id, assignmentId: a.id, part: 'anticipo', rate: Number(rate), notes },
                'Anticipo del 70 % registrado.',
              )
            }
          >
            Registrar anticipo 70 %
          </button>
        </div>
      )}
      {dyed && !advance && !reachedTintoreria(a) && (
        <p className="wk-caption">El anticipo se habilita cuando el satélite entregue a tintorería.</p>
      )}
      {a.bill && !closed && (
        <div className="pay-row">
          <label>
            Observaciones del pago
            <input maxLength={200} disabled={!canPay} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <span>
            {advance ? 'Saldo 30 %' : 'Total'} <strong>{money(due)}</strong>
          </span>
          <button
            className="wk-btn primary"
            disabled={!canPay}
            onClick={() =>
              send(
                'PROD_PAY',
                { cutId: c.id, assignmentId: a.id, part: advance ? 'saldo' : 'total', notes },
                advance ? 'Saldo del 30 % registrado. Cuenta pagada.' : 'Pago total registrado.',
              )
            }
          >
            {advance ? 'Registrar saldo 30 %' : 'Registrar pago total'}
          </button>
        </div>
      )}
      {!canPay && <p className="wk-caption">Solo consulta: los pagos los registran Yazmín o Martha.</p>}
    </div>
  );
}

// Programación de corte de René (reunión del 12 nov): qué se corta, con qué tela, el código base de la foto y la fecha.
// Va antes del trazo. Se ajusta (tablero, 15 dic: «no reprogramar sino ajustar») mientras no pase a corte.
function ProgramBoard({ ops, send, go }) {
  const p = ops.production,
    programs = Array.isArray(p.programs) ? p.programs : [];
  const blank = () => ({
    date: '',
    description: '',
    fabric: '',
    photoCode: '',
    finalCode: '',
    notes: '',
    quantities: curve(),
  });
  const [editing, setEditing] = useState(null),
    [cutting, setCutting] = useState(null);
  const open = programs.filter((x) => x.status === 'Programado').sort((a, b) => a.date.localeCompare(b.date)),
    done = programs.filter((x) => x.status !== 'Programado');
  return (
    <>
      <PageHead
        title="Programación de corte"
        description="René programa con Martha qué se corta: tallas, referencia de tela, descripción, código de referencia base, código final y fecha. Va antes del trazo."
      >
        <button className="wk-btn primary" onClick={() => setEditing(blank())}>
          <Plus size={18} />
          Programar corte
        </button>
      </PageHead>
      {editing && (
        <form
          className="production-panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (send('PROD_PROGRAM', { program: editing }, editing.id ? 'Programación ajustada.' : 'Corte programado.'))
              setEditing(null);
          }}
        >
          <h2>{editing.id ? `Ajustar ${editing.id}` : 'Nueva programación'}</h2>
          <div className="wk-form-grid">
            <label>
              Fecha de programación
              <input
                type="date"
                required
                value={editing.date}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
              />
            </label>
            <label>
              Descripción
              <input
                required
                maxLength={200}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </label>
            <label>
              Referencia de tela
              <input
                maxLength={200}
                value={editing.fabric}
                onChange={(e) => setEditing({ ...editing, fabric: e.target.value })}
              />
            </label>
            <label>
              Código de referencia base
              <input
                maxLength={200}
                value={editing.photoCode}
                onChange={(e) => setEditing({ ...editing, photoCode: e.target.value })}
              />
              <small>El de la foto o el molde</small>
            </label>
            <label>
              Código final
              <input
                maxLength={200}
                value={editing.finalCode || ''}
                onChange={(e) => setEditing({ ...editing, finalCode: e.target.value })}
              />
              <small>La referencia con la que sale. Puede quedar para después</small>
            </label>
            <label>
              Notas
              <input
                maxLength={200}
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
              />
            </label>
          </div>
          <QuantityFields value={editing.quantities} onChange={(v) => setEditing({ ...editing, quantities: v })} />
          <div className="production-actions">
            <button className="wk-btn primary">
              {editing.id ? 'Guardar' : 'Programar'} · {sum(editing.quantities)} prendas
            </button>
            <button type="button" className="wk-btn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
      {cutting && <NewCut send={send} go={go} program={cutting} close={() => setCutting(null)} />}
      <section className="program-board">
        <h2>Programados · {open.length}</h2>
        {open.length ? (
          <ol className="program-list">
            {open.map((x) => (
              <li key={x.id} className="program-card">
                <div className="program-date">
                  <strong>{fmt(x.date)}</strong>
                  <small>{x.id}</small>
                </div>
                <div>
                  <h3>{x.description}</h3>
                  <p>
                    {x.fabric ? `Tela ${x.fabric}` : 'Tela por definir'}
                    {x.photoCode ? ` · base ${x.photoCode}` : ''}
                    {x.finalCode ? ` · final ${x.finalCode}` : ' · código final por definir'} · {sum(x.quantities)}{' '}
                    prendas
                  </p>
                  <p className="wk-caption">
                    {sizes
                      .filter((s) => q(x.quantities, s) > 0)
                      .map((s) => `T${s}: ${x.quantities[s]}`)
                      .join(' · ')}
                    {x.notes ? ` · ${x.notes}` : ''}
                  </p>
                  {x.history.length > 1 && <p className="wk-caption">{x.history.at(-1)}</p>}
                </div>
                <div className="program-actions">
                  <button className="wk-btn" onClick={() => setEditing({ finalCode: '', ...x })}>
                    Ajustar
                  </button>
                  <button
                    className="wk-btn primary"
                    onClick={() => {
                      setEditing(null);
                      setCutting(x);
                    }}
                  >
                    Pasar a corte
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <Empty title="No hay cortes programados">Programa el próximo corte con su fecha, tela y tallas.</Empty>
        )}
        {done.length > 0 && (
          <>
            <h2>Ya en corte · {done.length}</h2>
            <ul className="program-done">
              {done.map((x) => (
                <li key={x.id}>
                  <span>
                    {x.id} · {x.description} · {fmt(x.date)}
                  </span>
                  <button className="wk-text-button" onClick={() => go(`cuts/${x.cutId}`)}>
                    Corte {x.cutId}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

// Control de satélites: enviado, vuelto, falta, calidad en la recepción y tiempo promedio. Producción lo ve sin dinero.
function SatelliteControl({ p, pick }) {
  const rows = satelliteControl(p),
    [all, setAll] = useState(false);
  const total = rows.reduce(
    (t, r) => ({ sent: t.sent + r.sent, back: t.back + r.back, missing: t.missing + r.missing }),
    { sent: 0, back: 0, missing: 0 },
  );
  return (
    <section className="production-panel sat-control">
      <div className="wk-section-head">
        <div>
          <h2>Control de satélites</h2>
          <p>
            {total.sent.toLocaleString('es-CO')} prendas enviadas · {total.back.toLocaleString('es-CO')} volvieron ·{' '}
            <strong>{total.missing.toLocaleString('es-CO')} faltan por volver</strong>
          </p>
        </div>
      </div>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Satélite</th>
              <th>Trabajos</th>
              <th>Enviadas</th>
              <th>Volvieron</th>
              <th>Faltan</th>
              <th>Calidad en Bodega</th>
              <th>Tiempo promedio</th>
            </tr>
          </thead>
          <tbody>
            {(all ? rows : rows.slice(0, 8)).map((r) => (
              <tr key={r.id}>
                <td>
                  <button className="wk-text-button" onClick={() => pick(r.id)}>
                    {r.name}
                  </button>
                </td>
                <td>
                  {r.assignments}
                  {r.open > 0 && <small>{r.open} en el satélite</small>}
                </td>
                <td>{r.sent.toLocaleString('es-CO')}</td>
                <td>
                  <span className="sat-bar" style={{ '--p': r.sent ? r.back / r.sent : 0 }} />
                  {r.back.toLocaleString('es-CO')}
                </td>
                <td>
                  <strong>{r.missing.toLocaleString('es-CO')}</strong>
                  {r.short > 0 && <small>{r.short} faltantes reportados</small>}
                </td>
                <td>{r.quality == null ? '—' : `${r.quality} % aptas`}</td>
                <td>{r.avgDays == null ? '—' : `${r.avgDays} días`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 8 && (
        <button className="wk-btn" onClick={() => setAll(!all)}>
          {all ? 'Ver los 8 con más pendientes' : `Ver los ${rows.length} satélites`}
        </button>
      )}
      <p className="wk-caption">
        Enviadas y vueltas salen de SEGUIMIENTO 2026 o del avance en COLOSO. La calidad sale de la recepción en Bodega y
        el tiempo de las fechas que registra COLOSO; el Excel no trae la fecha de regreso, por eso muchos muestran «—».
      </p>
    </section>
  );
}

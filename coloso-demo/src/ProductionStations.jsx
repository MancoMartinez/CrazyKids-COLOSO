import React, { useState } from 'react';
import { ArrowRight, Check, Clock, MapPin } from 'lucide-react';
import { PageHead, Empty } from './ui/work.jsx';
import { sum } from './operationsModel.js';
import {
  preStations,
  printSteps,
  designFields,
  finishingTasks,
  tasksFor,
  stationLabel,
  boardStations,
  routeText,
  currentPre,
  preOrder,
  cutStations,
  cutLocations,
  cutTitle,
  cutNumber,
  finishingDone,
  stageName,
  realData,
} from './productionModel.js';

const stamp = (v) => (v ? new Date(v.length === 10 ? `${v}T12:00:00-05:00` : v) : null);
export const fmt = (v) =>
  v
    ? stamp(v).toLocaleDateString('es-CO', {
        timeZone: 'America/Bogota',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
export const days = (from, to) =>
  from ? Math.max(0, Math.round(((to ? stamp(to) : new Date()) - stamp(from)) / 86400000)) : null;
const providerName = (p, a) => p.providers.find((x) => x.id === a.providerId)?.name || 'Sin asignar';
// Momento en que el corte quedó esperando una estación previa: fin de la anterior o fecha del corte.
export function waitingSince(c, k) {
  const order = preOrder(c),
    i = order.indexOf(k);
  return i > 0 ? c.pre[order[i - 1]].finishedAt : c.cutAt || c.date;
}
// La curva del corte, solo de consulta, visible en cada etapa: número de corte, referencia y prendas por talla.
// Pedido en la reunión del 12 de noviembre de 2026: en terminación la usan, por ejemplo, para cortar el caucho de la pretina sin ir a la pantalla del corte.
export const curveText = (q) =>
  Object.entries(q || {})
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `T${s}: ${n}`)
    .join(' · ');
export function CurveStrip({ c, quantities }) {
  const q = Object.entries(quantities || c.quantities).filter(([, n]) => n > 0);
  return (
    <div className="curve-strip" role="group" aria-label={`Curva del corte ${cutNumber(c)}`}>
      <span>
        <strong>{cutTitle(c)}</strong>
        {c.code || c.base}
        {c.name && ` · ${c.name}`}
      </span>
      <ul>
        {q.map(([size, n]) => (
          <li key={size}>
            <small>Talla {size}</small>
            <b>{n}</b>
          </li>
        ))}
        <li className="total">
          <small>Total</small>
          <b>{q.reduce((t, [, n]) => t + n, 0)}</b>
        </li>
      </ul>
    </div>
  );
}
export function Chip({ tone = '', children }) {
  return <span className={`prod-tag ${tone}`}>{children}</span>;
}
export function RouteChips({ c }) {
  if (!c.route) return <Chip>Sin ruta definida</Chip>;
  return (
    <span className="route-chips">
      {preStations
        .filter(([k]) => c.route[k])
        .map(([k, l]) => (
          <Chip key={k} tone={c.pre?.[k]?.status === 'Entregado' ? 'complete' : ''}>
            {l}
          </Chip>
        ))}
      <Chip tone={c.route.tintoreria == null ? 'attention' : ''}>
        {c.route.tintoreria == null ? 'Tintorería por definir' : c.route.tintoreria ? 'Tintorería' : 'Sin tintorería'}
      </Chip>
      {c.route.termo && <Chip>Termofijado</Chip>}
    </span>
  );
}

export function RoutePanel({ c, send }) {
  const blank = { laser: false, bordado: false, estampado: false, tintoreria: null, termo: false };
  const [r, setR] = useState(c.route || blank),
    [open, setOpen] = useState(false);
  const locked = (k) => !!c.route && (c.assignments.length > 0 || (c.pre?.[k] && c.pre[k].status !== 'Pendiente'));
  if (!c.route && c.assignments.length)
    return (
      <div className="production-panel">
        <h2>Ruta del corte</h2>
        <p>
          Corte de ejemplo con el recorrido anterior: Satélite, Tintorería, Fábrica y Terminación. Los cortes nuevos y
          los de 2026 usan estaciones.
        </p>
      </div>
    );
  return (
    <div className="production-panel">
      <div className="wk-section-head">
        <div>
          <h2>Ruta del corte</h2>
          <p>{c.route ? routeText(c.route) : 'Define por cuáles estaciones pasa este corte antes de asignarlo.'}</p>
        </div>
        <button className="wk-btn" onClick={() => setOpen(!open)}>
          {c.route ? 'Cambiar ruta' : 'Definir ruta'}
        </button>
      </div>
      {c.route && <RouteChips c={c} />}
      {open && (
        <form
          className="route-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (send('PROD_ROUTE', { cutId: c.id, route: r }, 'Ruta guardada.')) setOpen(false);
          }}
        >
          <fieldset>
            <legend>Antes del satélite</legend>
            {preStations.map(([k, l]) => (
              <label key={k} className="packing-check">
                <input
                  type="checkbox"
                  checked={!!r[k]}
                  disabled={locked(k)}
                  onChange={(e) => setR({ ...r, [k]: e.target.checked })}
                />
                {l}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Después del satélite</legend>
            <label>
              Tintorería
              <select
                value={r.tintoreria == null ? '' : r.tintoreria ? 'si' : 'no'}
                onChange={(e) => setR({ ...r, tintoreria: e.target.value === '' ? null : e.target.value === 'si' })}
              >
                <option value="">Por definir</option>
                <option value="si">Sí lleva</option>
                <option value="no">No lleva</option>
              </select>
            </label>
            <label className="packing-check">
              <input type="checkbox" checked={!!r.termo} onChange={(e) => setR({ ...r, termo: e.target.checked })} />
              Lleva termofijado en terminación
            </label>
          </fieldset>
          <div className="production-actions">
            <button className="wk-btn primary">Guardar ruta</button>
            <p className="wk-caption">
              Una estación ya iniciada o un corte ya asignado conserva sus estaciones previas.
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

function StationCard(props) {
  return (
    <>
      <CurveStrip c={props.c} />
      <StationCardBody {...props} />
    </>
  );
}
function StationCardBody({ c, k, p, send }) {
  const st = c.pre[k],
    label = stationLabel[k],
    turn = currentPre(c) === k,
    since = waitingSince(c, k);
  const [owner, setOwner] = useState(st.owner || p.owners?.[k] || ''),
    [qty, setQty] = useState(''),
    [note, setNote] = useState(''),
    [stitches, setStitches] = useState('');
  const [inks, setInks] = useState(st.inks ?? ''),
    [crafts, setCrafts] = useState(st.crafts || ''),
    [perGarment, setPerGarment] = useState(st.stitches ?? ''),
    [ficha, setFicha] = useState(() => Object.fromEntries(designFields.map(([f]) => [f, st[f] || ''])));
  const fichaFields = designFields.filter(([f]) => f !== 'technique' || k === 'estampado');
  const fichaInputs = fichaFields.map(([f, l]) => (
    <label key={f}>
      {l}
      <input maxLength={200} value={ficha[f]} onChange={(e) => setFicha({ ...ficha, [f]: e.target.value })} />
    </label>
  ));
  const fichaPatch = () => Object.fromEntries(fichaFields.map(([f]) => [f, ficha[f]]));
  const done = st.logs.reduce((n, l) => n + l.qty, 0),
    status = st.status === 'Pendiente' ? (turn ? 'En espera' : 'Pendiente') : st.status,
    nextStep = printSteps.find(([x]) => !st.steps?.[x]);
  const act = (move, extra, message) => send('PROD_STATION', { cutId: c.id, station: k, move, ...extra }, message);
  return (
    <section className="station-card" data-status={status}>
      <header>
        <h3>{label}</h3>
        <Chip tone={status === 'Entregado' ? 'complete' : status === 'En espera' ? 'attention' : ''}>{status}</Chip>
      </header>
      <dl className="production-provider-data">
        <div>
          <dt>Encargado</dt>
          <dd>{st.owner || (st.imported ? 'Sin registro en el Excel' : 'Por asignar')}</dd>
        </div>
        <div>
          <dt>Inicio</dt>
          <dd>{fmt(st.startedAt)}</dd>
        </div>
        <div>
          <dt>Fin</dt>
          <dd>{fmt(st.finishedAt)}</dd>
        </div>
        {status === 'En espera' && (
          <div>
            <dt>En espera desde</dt>
            <dd>
              {fmt(since)}
              {days(since) != null && ` · ${days(since)} días`}
            </dd>
          </div>
        )}
        {status === 'En proceso' && (
          <div>
            <dt>Avance registrado</dt>
            <dd>
              {done} de {sum(c.quantities)} prendas
            </dd>
          </div>
        )}
      </dl>
      {st.imported && (
        <p className="wk-caption">
          Estación dada por cumplida porque el corte ya aparece con satélite en SEGUIMIENTO 2026.
        </p>
      )}
      {status === 'Pendiente' && <p className="wk-caption">Espera a que termine la estación anterior.</p>}
      {status === 'En espera' && (
        <form
          className="production-actions"
          onSubmit={(e) => {
            e.preventDefault();
            act('start', { owner }, `${label} iniciado.`);
          }}
        >
          <label>
            Encargado
            <input required maxLength={200} value={owner} onChange={(e) => setOwner(e.target.value)} />
          </label>
          <button className="wk-btn primary">
            Iniciar {label.toLowerCase()} <ArrowRight size={16} />
          </button>
        </form>
      )}
      {status === 'En proceso' && (
        <>
          {k === 'estampado' && (
            <div className="station-steps">
              <ol className="production-route">
                {printSteps.map(([x, l]) => (
                  <li key={x} className={st.steps?.[x] ? 'done' : nextStep?.[0] === x ? 'current' : ''}>
                    {st.steps?.[x] && <Check size={14} />} {l}
                    {st.steps?.[x] && <small> · {fmt(st.steps[x])}</small>}
                  </li>
                ))}
              </ol>
              {nextStep && (
                <button
                  className="wk-btn"
                  onClick={() => act('step', { step: nextStep[0] }, `${nextStep[1]} completado.`)}
                >
                  Completar {nextStep[1].toLowerCase()}
                </button>
              )}
            </div>
          )}
          {k === 'estampado' && (
            <form
              className="wk-form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  'detail',
                  { patch: { inks: Number(inks) || 0, crafts, ...fichaPatch() } },
                  'Ficha de estampado guardada.',
                );
              }}
            >
              <label>
                Cantidad de tintas
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="1"
                  value={inks}
                  onChange={(e) => setInks(e.target.value)}
                />
              </label>
              <label>
                Manualidades (escarcha, flock…)
                <input maxLength={200} value={crafts} onChange={(e) => setCrafts(e.target.value)} />
              </label>
              {fichaInputs}
              <button className="wk-btn">Guardar ficha de estampado</button>
            </form>
          )}
          {k === 'bordado' && (
            <form
              className="wk-form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  'detail',
                  { patch: { stitches: Number(perGarment) || 0, ...fichaPatch() } },
                  'Ficha de bordado guardada.',
                );
              }}
            >
              <label>
                Puntadas por prenda
                <input
                  type="number"
                  min="0"
                  max="10000000"
                  step="1"
                  value={perGarment}
                  onChange={(e) => setPerGarment(e.target.value)}
                />
              </label>
              {fichaInputs}
              <button className="wk-btn">Guardar ficha de bordado</button>
              <p className="wk-caption">
                El bordado es un costo interno de Crazy Kids (Martha, 10 de noviembre). No se calcula por puntadas
                (reunión del 12 de noviembre). Falta definir cómo se costea.
              </p>
            </form>
          )}
          <form
            className="wk-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                act(
                  'log',
                  {
                    qty: Number(qty),
                    owner,
                    note,
                    ...(k === 'bordado' && stitches !== '' ? { stitches: Number(stitches) } : {}),
                  },
                  'Avance registrado.',
                )
              ) {
                setQty('');
                setNote('');
                setStitches('');
              }
            }}
          >
            <label>
              Prendas hechas hoy
              <input
                required
                type="number"
                min="1"
                max={sum(c.quantities) - done}
                step="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </label>
            <label>
              Operario
              <input required maxLength={200} value={owner} onChange={(e) => setOwner(e.target.value)} />
            </label>
            {k === 'bordado' && (
              <label>
                N.º de puntadas
                <input type="number" min="0" step="1" value={stitches} onChange={(e) => setStitches(e.target.value)} />
              </label>
            )}
            <label>
              Tallas u observaciones
              <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button className="wk-btn">Registrar avance</button>
          </form>
          <div className="production-actions">
            <p>
              {k === 'estampado' && nextStep
                ? 'Completa revelado, estampado y lavado para entregar.'
                : 'Entrega cuando todas las prendas estén listas para la siguiente estación.'}
            </p>
            <button
              className="wk-btn primary"
              disabled={k === 'estampado' && !!nextStep}
              onClick={() => act('finish', {}, `${label} entregado.`)}
            >
              Entregar a la siguiente estación <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
      {status === 'Entregado' && (st.inks != null || st.crafts || st.stitches != null) && (
        <p>
          {k === 'estampado'
            ? `${st.inks ?? 0} tintas${st.crafts ? ` · ${st.crafts}` : ''}`
            : `${st.stitches} puntadas por prenda`}
        </p>
      )}
      {(k === 'estampado' || k === 'bordado') && designFields.some(([f]) => st[f]) && (
        <dl className="design-sheet">
          {designFields
            .filter(([f]) => st[f])
            .map(([f, l]) => (
              <div key={f}>
                <dt>{l}</dt>
                <dd>{st[f]}</dd>
              </div>
            ))}
        </dl>
      )}
      {st.logs.length > 0 && (
        <details>
          <summary>Reporte diario · {st.logs.length} registros</summary>
          <div className="wk-table-wrap">
            <table className="wk-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Prendas</th>
                  <th>Operario</th>
                  {k === 'bordado' && <th>Puntadas</th>}
                  <th>Tallas / observaciones</th>
                </tr>
              </thead>
              <tbody>
                {st.logs.map((l, i) => (
                  <tr key={i}>
                    <td>{fmt(l.at)}</td>
                    <td>{l.qty}</td>
                    <td>{l.owner}</td>
                    {k === 'bordado' && <td>{l.stitches ?? '—'}</td>}
                    <td>{l.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
export function PreStationsPanel({ c, p, send }) {
  const order = preOrder(c);
  if (!c.route || !order.length) return null;
  return (
    <>
      <h2 className="wk-subheading">Estaciones antes del satélite</h2>
      {c.stage !== 'Cortado' && (
        <p className="wk-caption">Las estaciones se activan cuando el corte esté confirmado.</p>
      )}
      <div className="station-grid">
        {order.map((k) => (
          <StationCard key={k + c.pre[k].status} c={c} k={k} p={p} send={send} />
        ))}
      </div>
    </>
  );
}

export function TrackPanel(props) {
  return (
    <>
      <CurveStrip c={props.c} quantities={props.a.quantities} />
      <TrackPanelBody {...props} />
    </>
  );
}
function TrackPanelBody({ c, a, send }) {
  const t = a.track || {},
    fields = [
      ['remOut', 'Remisión de salida al satélite', 'text'],
      ['back', 'Cantidad que devolvió el satélite', 'int'],
      ['remIn', 'Remisión de entrada', 'text'],
      ...(c.route?.tintoreria === false
        ? []
        : [
            ['tint', 'Tintorería que procesa', 'dyer'],
            ['tQtyIn', 'Cantidad que entra a tintorería', 'int'],
            ['tRemIn', 'Remisión de entrada a tintorería', 'text'],
            ['tQtyOut', 'Cantidad que sale de tintorería', 'int'],
            ['tRemOut', 'Remisión de salida de tintorería', 'text'],
            ['inks', 'Cantidad de tintas', 'int'],
            ['colors', 'Colores', 'text'],
          ]),
      ['obs', 'Observaciones', 'text'],
    ];
  const [v, setV] = useState(Object.fromEntries(fields.map(([k]) => [k, t[k] ?? ''])));
  const patch = Object.fromEntries(
    fields
      .filter(([k]) => String(v[k]) !== String(t[k] ?? ''))
      .map(([k, , type]) => [k, type === 'int' ? Number(v[k]) || 0 : String(v[k])]),
  );
  const sent = sum(a.quantities),
    short = t.back > 0 ? sent - t.back : null,
    tShort = t.tQtyIn > 0 && t.tQtyOut > 0 ? t.tQtyIn - t.tQtyOut : null;
  return (
    <details className="track-panel">
      <summary>
        Remisiones y cantidades · enviado {sent}
        {t.back > 0 ? ` · devuelto ${t.back}` : ''}
        {short ? ` · ${short > 0 ? 'faltante' : 'sobrante'} ${Math.abs(short)}` : ''}
        {t.tint ? ` · ${t.tint}` : ''}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send('PROD_TRACK', { cutId: c.id, assignmentId: a.id, patch }, 'Seguimiento guardado.');
        }}
      >
        <div className="wk-form-grid">
          {fields.map(([k, label, type]) => (
            <label key={k}>
              {label}
              {type === 'dyer' ? (
                <>
                  <input
                    list="ck-dyers"
                    maxLength={200}
                    value={v[k]}
                    onChange={(e) => setV({ ...v, [k]: e.target.value })}
                  />
                  <datalist id="ck-dyers">
                    {realData.dyers
                      .filter((d) => d !== 'NO LLEVA')
                      .map((d) => (
                        <option key={d} value={d} />
                      ))}
                  </datalist>
                </>
              ) : (
                <input
                  type={type === 'int' ? 'number' : 'text'}
                  min="0"
                  step="1"
                  maxLength={200}
                  value={v[k]}
                  onChange={(e) => setV({ ...v, [k]: e.target.value })}
                />
              )}
            </label>
          ))}
        </div>
        <div className="production-actions">
          <p>
            {short != null &&
              short !== 0 &&
              `${short > 0 ? 'Faltante' : 'Sobrante'} del satélite: ${Math.abs(short)}. `}
            {tShort != null && `Faltante de tintorería: ${tShort}. `}
            {t.cash && `Recibo de caja: ${t.cash}.`}
          </p>
          <button className="wk-btn" disabled={!Object.keys(patch).length || !!a.bill}>
            Guardar seguimiento
          </button>
        </div>
      </form>
    </details>
  );
}

function TaskRow({ c, a, p, k, label, send }) {
  const task = a.finishing.tasks[k],
    [owner, setOwner] = useState(task?.owner || p.owners?.[k] || ''),
    [d1, setD1] = useState(task?.a || ''),
    [d2, setD2] = useState(task?.b || '');
  const go = (status) =>
    send(
      'PROD_FINISHING',
      { cutId: c.id, assignmentId: a.id, move: 'task', task: k, status, owner, a: d1, b: d2 },
      `${label}: ${status === 'Hecho' ? 'terminado' : 'en proceso'}.`,
    );
  const done = task?.status === 'Hecho';
  return (
    <tr data-task={k}>
      <th>
        <strong>{label}</strong>
        <small>
          {done ? `Hecho · ${fmt(task.doneAt)}` : task ? `En proceso desde ${fmt(task.startedAt)}` : 'En espera'}
        </small>
      </th>
      <td>
        <input
          aria-label={`Encargado de ${label}`}
          maxLength={200}
          disabled={done}
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        />
      </td>
      <td>
        <input
          aria-label={`Dato 1 de ${label}`}
          maxLength={200}
          disabled={done}
          value={d1}
          onChange={(e) => setD1(e.target.value)}
        />
      </td>
      <td>
        <input
          aria-label={`Dato 2 de ${label}`}
          maxLength={200}
          disabled={done}
          value={d2}
          onChange={(e) => setD2(e.target.value)}
        />
      </td>
      <td className="task-actions">
        {done ? (
          <Chip tone="complete">Hecho</Chip>
        ) : (
          <>
            {!task && (
              <button className="wk-btn" disabled={!owner.trim()} onClick={() => go('En proceso')}>
                Iniciar
              </button>
            )}
            <button className="wk-btn primary" disabled={!owner.trim()} onClick={() => go('Hecho')}>
              Marcar hecho
            </button>
          </>
        )}
      </td>
    </tr>
  );
}
export function FinishingFloor(props) {
  return (
    <>
      <CurveStrip c={props.c} quantities={props.a.quantities} />
      <FinishingFloorBody {...props} />
    </>
  );
}
function FinishingFloorBody({ c, a, p, send }) {
  const f = a.finishing,
    all = sum(a.quantities),
    [qty, setQty] = useState(all),
    [place, setPlace] = useState('');
  const tasks = tasksFor(c),
    ready = finishingDone(c, a);
  if (!f)
    return (
      <form
        className="finishing-floor"
        onSubmit={(e) => {
          e.preventDefault();
          send(
            'PROD_FINISHING',
            { cutId: c.id, assignmentId: a.id, move: 'receive', qty: Number(qty), place },
            'Recepción en terminación registrada.',
          );
        }}
      >
        <h3>1. Recepción en terminación</h3>
        <p>
          Registra lo que llega del proceso anterior. Las prendas pueden quedar en otra bodega mientras esperan turno en
          el piso.
        </p>
        <div className="wk-form-grid">
          <label>
            Prendas recibidas
            <input
              required
              type="number"
              min="1"
              max={all}
              step="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </label>
          <label>
            Dónde quedan mientras esperan
            <input
              maxLength={200}
              placeholder="Ej.: bodega 2"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
            />
          </label>
        </div>
        <button className="wk-btn primary">Registrar recepción</button>
      </form>
    );
  return (
    <div className="finishing-floor">
      <h3>1. Recepción en terminación</h3>
      <p>
        <Check size={15} /> {f.qty} de {all} prendas recibidas el {fmt(f.receivedAt)}
        {f.place && ` · ${f.place}`}
        {f.qty < all && ` · faltan ${all - f.qty}`}
      </p>
      <h3>2. Proceso de terminación</h3>
      {!f.floorAt ? (
        <div className="production-actions">
          <p>
            <Clock size={15} /> En espera fuera del piso desde {fmt(f.receivedAt)}.
          </p>
          <button
            className="wk-btn primary"
            onClick={() =>
              send(
                'PROD_FINISHING',
                { cutId: c.id, assignmentId: a.id, move: 'floor' },
                'Prendas en el piso de terminación.',
              )
            }
          >
            Pasar al piso de terminación <ArrowRight size={16} />
          </button>
        </div>
      ) : (
        <>
          <p>En piso desde {fmt(f.floorAt)}. Las labores no tienen orden fijo.</p>
          <div className="wk-table-wrap">
            <table className="wk-table finishing-tasks">
              <thead>
                <tr>
                  <th>Labor</th>
                  <th>Encargado</th>
                  <th>Dato 1 · por confirmar</th>
                  <th>Dato 2 · por confirmar</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tasks.map(([k, label]) => (
                  <TaskRow key={k + (f.tasks[k]?.status || '')} c={c} a={a} p={p} k={k} label={label} send={send} />
                ))}
              </tbody>
            </table>
          </div>
          <p className="wk-caption">
            Los dos datos de cada labor son texto libre. Su significado queda por confirmar con Crazy Kids.
          </p>
        </>
      )}
      <h3>3. Pasa a Bodega</h3>
      <div className="production-actions">
        <p>
          {ready
            ? 'Labores completas. Define las referencias finales para que Bodega reciba.'
            : 'Disponible cuando todas las labores estén hechas.'}
        </p>
        <button
          className="wk-btn primary"
          disabled={!ready}
          onClick={() =>
            send(
              'PROD_ADVANCE',
              { cutId: c.id, assignmentId: a.id },
              'Labores completas. Define las referencias finales.',
            )
          }
        >
          Definir referencias finales <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function OwnersPanel({ p, send, keys }) {
  return (
    <details className="production-panel">
      <summary>Encargados por estación</summary>
      <p>
        El encargado es rotativo en la operación. Por ahora se deja uno fijo por estación y se propone al iniciar cada
        trabajo.
      </p>
      <div className="wk-form-grid">
        {keys.map(([k, label]) => (
          <label key={k}>
            {label}
            <input
              maxLength={200}
              defaultValue={p.owners?.[k] || ''}
              onBlur={(e) => {
                if (e.target.value.trim() !== (p.owners?.[k] || ''))
                  send('PROD_OWNER', { station: k, name: e.target.value }, 'Encargado guardado.');
              }}
            />
          </label>
        ))}
      </div>
    </details>
  );
}

const optional = {
  laser: (c) => c.route?.laser && c.pre.laser.status === 'Pendiente',
  bordado: (c) => c.route?.bordado && c.pre.bordado.status === 'Pendiente',
  estampado: (c) => c.route?.estampado && c.pre.estampado.status === 'Pendiente',
  tintoreria: (c) => c.route?.tintoreria === true && c.assignments.some((a) => a.stage === 'Satélite'),
};
export function StationsBoard({ ops, send, go }) {
  const p = ops.production,
    [station, setStation] = useState('bordado'),
    [search, setSearch] = useState('');
  const cuts = p.cuts.filter((c) => !c.companion),
    by = Object.fromEntries(boardStations.map(([k]) => [k, []]));
  for (const c of cuts) for (const k of cutStations(c)) by[k]?.push(c);
  const match = (c) =>
    !search.trim() ||
    `${cutNumber(c)} ${c.name || ''} ${c.base} ${c.code || ''}`.toLowerCase().includes(search.trim().toLowerCase());
  const here = by[station].filter(match),
    coming = optional[station]
      ? cuts.filter((c) => optional[station](c) && !cutStations(c).includes(station)).filter(match)
      : [];
  const state = (c) => {
    if (c.pre?.[station]) {
      const st = c.pre[station];
      return st.status === 'En proceso'
        ? [`En proceso · ${st.owner}`, st.startedAt]
        : ['En espera', waitingSince(c, station)];
    }
    const a = c.assignments.find(
      (a) =>
        ({ Satélite: 'satelite', Tintorería: 'tintoreria', Fábrica: 'terminacion', Terminación: 'terminacion' })[
          a.stage
        ] === station,
    );
    return [
      a ? `${stageName(a, c)} · ${providerName(p, a)}` : cutLocations(c).join(', '),
      a?.dates?.[a.stage] || (station === 'corte' ? c.date : null),
    ];
  };
  const Table = ({ rows, where }) => (
    <div className="wk-table-wrap">
      <table className="wk-table">
        <thead>
          <tr>
            <th>Corte</th>
            <th>Prenda</th>
            <th>Prendas</th>
            <th>{where ? 'Dónde está ahora' : 'Estado en la estación'}</th>
            <th>Desde</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 80).map((c) => {
            const [text, since] = where ? [cutLocations(c).join(', '), null] : state(c);
            return (
              <tr key={c.id}>
                <td>
                  <strong>{cutTitle(c)}</strong>
                  <small>{fmt(c.date)}</small>
                </td>
                <td>
                  {c.name || c.base}
                  <small>{c.code}</small>
                </td>
                <td>
                  {sum(c.quantities)}
                  <small>{curveText(c.quantities)}</small>
                </td>
                <td>
                  {where && <MapPin size={14} />} {text}
                </td>
                <td>
                  {since ? (
                    <>
                      {fmt(since)}
                      <small>{days(since)} días</small>
                    </>
                  ) : (
                    'Sin fecha registrada'
                  )}
                </td>
                <td>
                  <button className="wk-btn" onClick={() => go(`cuts/${c.id}`)}>
                    Abrir corte
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  return (
    <>
      <PageHead
        title="Estaciones"
        description="Qué hay en cada estación, qué está esperando y desde cuándo. Un corte repartido entre satélites puede aparecer en varias."
      />
      <nav className="reference-tabs station-tabs">
        {boardStations.map(([k, label]) => (
          <button key={k} aria-pressed={k === station} onClick={() => setStation(k)}>
            <strong>{label}</strong>
            <span>{by[k].length} cortes</span>
          </button>
        ))}
      </nav>
      <div className="wk-toolbar">
        <label>
          Buscar corte, prenda o código
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <span>
          {here.length} en esta estación{here.length > 80 ? ' · se muestran 80' : ''}
        </span>
      </div>
      {here.length ? (
        <Table rows={here} />
      ) : (
        <Empty title="Nada en esta estación">No hay cortes aquí con el filtro actual.</Empty>
      )}
      {station === 'satelite' && (
        <p className="wk-caption">
          La mayoría de los cortes de 2026 no trae «Estado del corte» en el Excel. Aparecen en Satélite hasta que
          alguien registre su avance aquí.
        </p>
      )}
      {optional[station] && (
        <>
          <h2 className="wk-subheading">
            Por llegar a {boardStations.find((x) => x[0] === station)[1].toLowerCase()} · {coming.length}
          </h2>
          <p className="wk-caption">Cortes que llevan esta estación y todavía están en otro lugar.</p>
          {coming.length ? <Table rows={coming} where /> : <p>Ningún corte pendiente por llegar.</p>}
        </>
      )}
      <OwnersPanel p={p} send={send} keys={preStations} />
    </>
  );
}

export function FinishingQueue({ ops, send, go }) {
  const p = ops.production,
    rows = p.cuts.flatMap((c) =>
      c.route ? c.assignments.filter((a) => ['Fábrica', 'Terminación'].includes(a.stage)).map((a) => ({ c, a })) : [],
    );
  const groups = [
    ['Por recibir', (x) => x.a.stage === 'Fábrica' && !x.a.finishing],
    ['En espera fuera del piso', (x) => x.a.stage === 'Fábrica' && x.a.finishing && !x.a.finishing.floorAt],
    ['En piso', (x) => x.a.stage === 'Fábrica' && x.a.finishing?.floorAt],
    ['Listas para definir referencias', (x) => x.a.stage === 'Terminación'],
  ];
  return (
    <>
      <PageHead
        title="Terminación"
        description="Recepción, labores del piso y paso a Bodega. Cada labor tiene su encargado."
      />
      <div className="warehouse-legend">
        {groups.map(([label, fn]) => (
          <span key={label}>
            {label}: {rows.filter(fn).length}
          </span>
        ))}
      </div>
      {!rows.length && (
        <Empty title="Nada en terminación">
          Aquí aparecen las asignaciones cuando salen de satélite o de tintorería.
        </Empty>
      )}
      {rows.map(({ c, a }) => (
        <section className="production-panel" key={a.id}>
          <div className="wk-section-head">
            <div>
              <h2>
                {cutTitle(c)} · {c.name || c.base}
              </h2>
              <p>
                {providerName(p, a)} · {sum(a.quantities)} prendas{c.code && ` · ${c.code}`}
              </p>
            </div>
            <button className="wk-btn" onClick={() => go(`cuts/${c.id}`)}>
              Abrir corte
            </button>
          </div>
          {a.stage === 'Fábrica' ? (
            <FinishingFloor
              key={a.id + (a.finishing?.floorAt || a.finishing?.receivedAt || '')}
              c={c}
              a={a}
              p={p}
              send={send}
            />
          ) : (
            <p>Labores completas. Abre el corte para definir referencias, colores y acabados.</p>
          )}
        </section>
      ))}
      <OwnersPanel p={p} send={send} keys={finishingTasks} />
    </>
  );
}

export function CutSummary({ c, p }) {
  const rows = [
    [
      'Corte',
      c.stage === 'Cortado' ? 'Cortado' : c.stage,
      c.cutter || '—',
      c.date,
      c.cutAt || c.date,
      [c.fabric, c.used && `${c.used} ${c.unit.toLowerCase()}`, c.avg && `promedio ${c.avg}`, c.layers]
        .filter(Boolean)
        .join(' · '),
    ],
  ];
  for (const k of preOrder(c)) {
    const st = c.pre[k];
    rows.push([
      stationLabel[k],
      st.status === 'Pendiente' && currentPre(c) === k ? 'En espera' : st.status,
      st.owner || '—',
      st.startedAt,
      st.finishedAt,
      [
        st.logs.length && `${st.logs.reduce((n, l) => n + l.qty, 0)} prendas reportadas`,
        st.stitches != null && `${st.stitches} puntadas`,
        st.inks != null && `${st.inks} tintas`,
        st.crafts,
        st.imported && 'Sin fechas en el Excel',
      ]
        .filter(Boolean)
        .join(' · '),
    ]);
  }
  for (const a of c.assignments) {
    const t = a.track || {},
      d = a.dates || {},
      f = a.finishing,
      after = (s) =>
        ['Tintorería', 'Fábrica', 'Terminación', 'Terminado', 'En bodega'].indexOf(a.stage) >=
        ['Tintorería', 'Fábrica', 'Terminación', 'Terminado', 'En bodega'].indexOf(s);
    rows.push([
      `Satélite · ${providerName(p, a)}`,
      a.stage === 'Satélite' ? stageName(a, c) : 'Entregado',
      providerName(p, a),
      d.Satélite,
      d.Tintorería || d.Fábrica,
      [
        `enviado ${sum(a.quantities)}`,
        t.remOut && `rem. salida ${t.remOut}`,
        t.back > 0 && `devuelto ${t.back}`,
        t.remIn && `rem. entrada ${t.remIn}`,
        t.back > 0 &&
          sum(a.quantities) - t.back !== 0 &&
          `${sum(a.quantities) > t.back ? 'faltante' : 'sobrante'} ${Math.abs(sum(a.quantities) - t.back)}`,
      ]
        .filter(Boolean)
        .join(' · '),
    ]);
    if (c.route?.tintoreria || t.tint)
      rows.push([
        `Tintorería${t.tint ? ` · ${t.tint}` : ''}`,
        a.stage === 'Tintorería' ? 'En proceso' : after('Fábrica') ? 'Entregado' : 'Pendiente',
        t.tint || '—',
        d.Tintorería,
        d.Fábrica,
        [
          t.inks != null && `${t.inks} tintas`,
          t.colors && `colores: ${t.colors}`,
          t.tQtyIn > 0 && `entran ${t.tQtyIn}`,
          t.tQtyOut > 0 && `salen ${t.tQtyOut}`,
        ]
          .filter(Boolean)
          .join(' · '),
      ]);
    if (c.route)
      rows.push([
        'Terminación',
        a.stage === 'Fábrica' ? stageName(a, c) : after('Terminación') ? 'Entregado' : 'Pendiente',
        '—',
        f?.receivedAt || d.Fábrica,
        d.Terminación,
        f
          ? [
              `recibidas ${f.qty}`,
              f.place,
              `${tasksFor(c).filter(([k]) => f.tasks[k]?.status === 'Hecho').length} de ${tasksFor(c).length} labores`,
            ]
              .filter(Boolean)
              .join(' · ')
          : '',
      ]);
    rows.push([
      'Bodega',
      a.stage === 'En bodega'
        ? 'En bodega · según Excel'
        : a.outputs.length
          ? a.outputs.every((o) => o.receipt)
            ? 'Recibido'
            : 'Por recibir'
          : 'Pendiente',
      '—',
      d.Terminado,
      a.outputs.find((o) => o.receipt)?.receipt.receivedAt,
      a.outputs.map((o) => `${o.ref} · ${sum(o.quantities)}`).join(' / '),
    ]);
  }
  const code = (c.code || '').length >= 4 ? c.code.toUpperCase() : null,
    old = code ? realData.kardex.filter((k) => (k.cut || '').toUpperCase().includes(code)) : [],
    outs = (p.supplyOuts || []).filter((o) => o.cutId === c.id);
  return (
    <section className="production-panel">
      <h2>Resumen del corte</h2>
      <div className="warehouse-legend">
        <span>Bordado: {c.route?.bordado ? 'sí' : 'no'}</span>
        <span>Estampado: {c.route?.estampado ? 'sí' : 'no'}</span>
        <span>
          Tintorería: {c.route ? (c.route.tintoreria == null ? 'por definir' : c.route.tintoreria ? 'sí' : 'no') : '—'}
        </span>
        <span>Ubicación: {cutLocations(c).join(', ')}</span>
      </div>
      <div className="wk-table-wrap">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Estación</th>
              <th>Estado</th>
              <th>Encargado</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Días</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th>{r[0]}</th>
                <td>{r[1]}</td>
                <td>{r[2]}</td>
                <td>{fmt(r[3])}</td>
                <td>{fmt(r[4])}</td>
                <td>{r[3] && r[4] ? days(r[3], r[4]) : '—'}</td>
                <td>{r[5] || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Insumos entregados a este corte</h3>
      {old.length + outs.length ? (
        <div className="wk-table-wrap">
          <table className="wk-table">
            <thead>
              <tr>
                <th>Insumo</th>
                <th>Cantidad</th>
                <th>Fecha</th>
                <th>Origen</th>
              </tr>
            </thead>
            <tbody>
              {outs.map((o) => (
                <tr key={o.id}>
                  <td>
                    {o.category} {o.ref}
                    {o.size && ` · ${o.size}`}
                  </td>
                  <td>{o.qty}</td>
                  <td>{fmt(o.at)}</td>
                  <td>Registrado aquí · {o.owner}</td>
                </tr>
              ))}
              {old.map((k, i) => (
                <tr key={i}>
                  <td>{k.item}</td>
                  <td>{k.qty || '—'}</td>
                  <td>{/^\d{4}-\d\d-\d\d$/.test(k.date || '') ? fmt(k.date) : k.date || '—'}</td>
                  <td>Kardex del Excel · {k.cut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="wk-caption">
          Sin salidas de insumos asociadas. Las del Excel se enlazan cuando el kardex menciona el código{' '}
          {c.code || 'final'}.
        </p>
      )}
    </section>
  );
}

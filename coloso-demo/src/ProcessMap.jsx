import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from './store.js';
import { normalizeOperations } from './operationsModel.js';
import { cutStations } from './productionModel.js';
import { W, H, NODE, hub, quads, nodes, flows, spokes, ring, position, flowPath, questions } from './processLayout.js';
import icon from './assets/ck-icon.png';

const labels = { ok: 'Funciona en la demo', partial: 'Funciona en parte', todo: 'Por definir' };
export default function ProcessMap() {
  const navigate = useNavigate(),
    setRole = useStore((s) => s.setOpsRole),
    ops = normalizeOperations(useStore((s) => s.demo).operations),
    [picked, setPicked] = useState('trazo');
  const counts = {};
  for (const c of ops.production.cuts) for (const k of cutStations(c)) counts[k] = (counts[k] || 0) + 1;
  const node = nodes.find((n) => n.id === picked),
    quad = quads.find((q) => q.id === node.quad),
    role = node.role !== undefined ? node.role : quad.role;
  const open = () => {
    setRole(role);
    navigate(role ? `/demo/operations/${role}/${node.path}` : `/demo/${node.path}`);
  };
  return (
    <div className="work-access process-map">
      <header>
        <span className="work-brand">
          <img src={icon} alt="" />
          <strong>COLOSO</strong>
        </span>
        <span>Mapa del proceso</span>
        <a href="#/demo/operations/envivo">En vivo · Ventas</a>
        <a href="#/demo/operations">Áreas de trabajo</a>
        <a href="#/demo/inbox" onClick={() => setRole(null)}>
          Espacio comercial
        </a>
      </header>
      <main id="main" tabIndex={-1}>
        <h1>Mapa del proceso</h1>
        <p>
          Ventas y locales, Producción, Bodega y Administración trabajan sobre la misma información. Lo que registra una
          lo ven las demás, y Administración lo consolida en costos e inventarios. Toca una etapa para ver qué hace y
          abrirla.
        </p>
        <div className="warehouse-legend">
          {Object.entries(labels).map(([k, l]) => (
            <span key={k} className={`map-key ${k}`}>
              {l}
            </span>
          ))}
          <span>Línea continua: flujo · Punteada: por conectar</span>
        </div>
        <div className="map-diagram">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="group"
            aria-label="Arquitectura de COLOSO, el software de Crazy Kids: cuatro áreas alrededor de la información compartida"
          >
            <defs>
              <marker
                id="map-arrow"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0 0L10 5L0 10z" fill="#6f7f99" />
              </marker>
              <marker
                id="map-arrow-strong"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M0 0L10 5L0 10z" fill="#523af0" />
              </marker>
            </defs>
            {quads.map((q) => (
              <g key={q.id}>
                <rect className={`map-quad ${q.id}`} x={q.x} y={q.y} width={q.w} height={q.h} rx="22" />
                <text className="map-quad-title" x={q.x + 20} y={q.y + 36}>
                  {q.title}
                </text>
              </g>
            ))}
            {ring.map((r) => (
              <g key={r.label}>
                <path className={`map-ring ${r.dashed ? 'dashed' : ''}`} d={r.d} markerEnd="url(#map-arrow-strong)" />
                <text className="map-link-label strong" x={r.lx} y={r.ly} textAnchor={r.anchor}>
                  {r.label}
                </text>
              </g>
            ))}
            {spokes.map((s) => (
              <g key={s.quad}>
                <path className="map-spoke" d={s.d} markerStart="url(#map-arrow)" markerEnd="url(#map-arrow)" />
                <text className="map-link-label" x={s.lx} y={s.ly} textAnchor={s.anchor}>
                  {s.label}
                </text>
              </g>
            ))}
            <rect className="map-hub" x={hub.x} y={hub.y} width={hub.w} height={hub.h} rx="26" />
            <text className="map-hub-title" x={hub.x + hub.w / 2} y={hub.y + 40} textAnchor="middle">
              {hub.title}
            </text>
            {hub.stores.map((s, i) => (
              <text key={s} className="map-hub-store" x={hub.x + hub.w / 2} y={hub.y + 74 + i * 27} textAnchor="middle">
                {s}
              </text>
            ))}
            <text className="map-hub-note" x={hub.x + hub.w / 2} y={hub.y + hub.h - 18} textAnchor="middle">
              Hoy: guardada en este navegador
            </text>
            {flows.map((f) => (
              <path
                key={f[0] + f[1]}
                className={`map-flow ${f[2] ? 'dashed' : ''}`}
                d={flowPath(f)}
                markerEnd="url(#map-arrow)"
                markerStart={f[3] ? 'url(#map-arrow)' : undefined}
              />
            ))}
            {nodes.map((n) => {
              const p = position(n);
              return (
                <foreignObject key={n.id} x={p.x} y={p.y} width={NODE.w} height={NODE.h}>
                  <button
                    className={`map-node ${n.status}`}
                    aria-pressed={n.id === picked}
                    onClick={() => setPicked(n.id)}
                    onDoubleClick={() => {
                      if (n.path) {
                        setPicked(n.id);
                      }
                    }}
                  >
                    <span>{n.title}</span>
                    {n.station && <b>{counts[n.station] || 0}</b>}
                    {n.pending && <i aria-label={`${n.pending.length} temas por definir`}>{n.pending.length}</i>}
                  </button>
                </foreignObject>
              );
            })}
          </svg>
        </div>
        <section className={`map-detail ${node.status}`} aria-live="polite">
          <div>
            <span className="map-area">
              {node.role === null ? 'Canal comercial' : node.role === 'store' ? 'Locales' : quad.title}
            </span>
            <h2>{node.title}</h2>
            <span className={`map-key ${node.status}`}>{labels[node.status]}</span>
            <p>{node.does}</p>
            {node.station && <p className="map-count">{counts[node.station] || 0} cortes aquí ahora</p>}
          </div>
          <div>
            {node.pending ? (
              <>
                <h3>Por definir</h3>
                <ul>
                  {node.pending.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="wk-caption">Sin temas pendientes anotados.</p>
            )}
            {node.path ? (
              <button className="wk-btn primary" onClick={open}>
                Abrir en la app <ArrowRight size={16} />
              </button>
            ) : (
              <span className="wk-caption">Aún sin pantalla</span>
            )}
          </div>
        </section>
        <h2 className="wk-subheading">Preguntas por área para seguir construyendo</h2>
        <div className="map-questions">
          {[
            { id: 'ventas', title: 'Ventas y canal comercial' },
            { id: 'locales', title: 'Locales' },
            ...quads.slice(1),
          ].map((q) => (
            <section key={q.id}>
              <h3>{q.title}</h3>
              <ol>
                {questions[q.id].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <p className="wk-caption">
          Prototipo: la información compartida se guarda en este navegador. Usuarios con contraseña propia y una base de
          datos compartida son la siguiente etapa. Actualizado con el tablero el 15 de diciembre.
        </p>
      </main>
    </div>
  );
}

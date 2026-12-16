// Pestaña de Diseño (nota del tablero, 28 nov): Diseño avisa a Ventas qué cambia en el catálogo y ambos siguen cada
// aviso hasta que queda publicado. No toca el catálogo de Publuu: es la conversación ordenada entre las dos áreas.
import React, { useState } from 'react';
import { PageHead, Empty } from './ui/work.jsx';
import { designKinds, designStatuses } from './operationsModel.js';

const when = (iso) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });

export default function DesignBoard({ ops, send, role }) {
  const notes = Array.isArray(ops.designNotes) ? ops.designNotes : [],
    [type, setType] = useState(designKinds[0]),
    [ref, setRef] = useState(''),
    [text, setText] = useState(''),
    [filter, setFilter] = useState('Abiertos');
  const shown = notes.filter(
    (n) => filter === 'Todos' || (filter === 'Abiertos') === (n.status !== 'Publicado en el catálogo'),
  );
  return (
    <>
      <PageHead
        title="Diseño y catálogo"
        description={
          role === 'design'
            ? 'Avisa a Ventas qué cambia en el catálogo: referencias nuevas, fotos, colores o retiros. Ventas responde y lo marca cuando está publicado.'
            : 'Lo que Diseño avisa sobre el catálogo. Responde y marca cada aviso cuando quede publicado en Publuu.'
        }
      />
      <form
        className="production-panel design-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (send('DESIGN_NOTE', { noteType: type, ref, text }, 'Aviso enviado.')) {
            setRef('');
            setText('');
          }
        }}
      >
        <h2>Nuevo aviso</h2>
        <div className="wk-form-grid">
          <label>
            Qué cambia
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {designKinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Referencia
            <input
              list="ck-design-refs"
              maxLength={40}
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="Opcional"
            />
            <datalist id="ck-design-refs">
              {ops.retail.articles.slice(0, 400).map((a) => (
                <option key={a.ref} value={a.ref}>
                  {a.name}
                </option>
              ))}
            </datalist>
          </label>
        </div>
        <label>
          Detalle
          <textarea rows="2" maxLength={600} value={text} onChange={(e) => setText(e.target.value)} required />
        </label>
        <button className="wk-btn primary" disabled={!text.trim()}>
          Enviar aviso
        </button>
      </form>
      <div className="period-seg design-filter">
        {['Abiertos', 'Publicados', 'Todos'].map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      {shown.length ? (
        <ol className="design-list">
          {shown.map((n) => (
            <DesignNote key={n.id} note={n} send={send} />
          ))}
        </ol>
      ) : (
        <Empty title="Sin avisos aquí">Cuando Diseño o Ventas envíen un aviso, aparece en esta lista.</Empty>
      )}
    </>
  );
}

function DesignNote({ note: n, send }) {
  const [reply, setReply] = useState('');
  const tone = n.status === 'Publicado en el catálogo' ? 'success' : n.status === 'En revisión' ? 'active' : 'warning';
  return (
    <li className={`design-card ${tone}`}>
      <header>
        <span className="design-tag">{n.type}</span>
        {n.ref && <strong>{n.ref}</strong>}
        <small>
          {n.id} · {n.by} · {when(n.at)}
        </small>
        <select
          aria-label={`Estado de ${n.id}`}
          className={`wk-status ${tone}`}
          value={n.status}
          onChange={(e) =>
            send('DESIGN_STATUS', { noteId: n.id, status: e.target.value }, `${n.id}: ${e.target.value}.`)
          }
        >
          {designStatuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </header>
      <p>{n.text}</p>
      {n.replies.length > 0 && (
        <ul className="design-replies">
          {n.replies.map((r, i) => (
            <li key={i}>
              <strong>{r.by}</strong> {r.text} <small>{when(r.at)}</small>
            </li>
          ))}
        </ul>
      )}
      <div className="design-reply">
        <input maxLength={600} placeholder="Responder" value={reply} onChange={(e) => setReply(e.target.value)} />
        <button
          className="wk-btn"
          disabled={!reply.trim()}
          onClick={() => send('DESIGN_REPLY', { noteId: n.id, text: reply }, 'Respuesta enviada.') && setReply('')}
        >
          Responder
        </button>
      </div>
    </li>
  );
}

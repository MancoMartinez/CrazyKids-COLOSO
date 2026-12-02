import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Play, RotateCcw, LogOut } from 'lucide-react';
import { useStore } from './store.js';
import { normalizeOperations } from './operationsModel.js';
import { userById } from './users.js';
import { liveSteps, liveOrder, boardItems, liveQuestions } from './liveSales.js';
import icon from './assets/ck-icon.png';

export function useLive() {
  const demo = useStore((s) => s.demo),
    dispatch = useStore((s) => s.dispatch),
    setRole = useStore((s) => s.setOpsRole),
    setUser = useStore((s) => s.setOpsUser),
    navigate = useNavigate();
  const ops = normalizeOperations(demo.operations),
    live = demo.liveSales;
  const target = (step, alt) => {
    const t = alt || step;
    const path = typeof t.path === 'function' ? t.path(ops, live) : t.path;
    return t.user
      ? { user: t.user, to: `/demo/operations/${userById(t.user).role}/${path}` }
      : t.href
        ? { to: t.href }
        : null;
  };
  const open = (i, alt) => {
    dispatch({ type: 'OPS_LIVE_STEP', index: i });
    const t = target(liveSteps[i], alt);
    if (!t) {
      setRole(null);
      navigate('/demo/operations/envivo');
      return;
    }
    if (t.user) setUser(t.user);
    else setRole(null);
    navigate(t.to);
  };
  return { ops, live, dispatch, open, setRole, navigate };
}
const isDone = (s, ops, live) => !!s.done?.(ops, live);

export default function LiveSales() {
  const { ops, live, dispatch, open, setRole, navigate } = useLive(),
    order = live && liveOrder(ops, live);
  const done = live ? liveSteps.filter((s) => s.done && isDone(s, ops, live)).length : 0,
    total = liveSteps.filter((s) => s.done).length;
  return (
    <div className="work-access live-sales">
      <header>
        <span className="work-brand">
          <img src={icon} alt="" />
          <strong>COLOSO</strong>
        </span>
        <span>En vivo · Ventas</span>
        <a href="#/demo/operations/mapa">Mapa del proceso</a>
        <a href="#/demo/operations">Entrar con usuario</a>
      </header>
      <main id="main" tabIndex={-1}>
        <h1>Demo en vivo · Ventas de principio a fin</h1>
        <p>
          Un mismo pedido recorre COLOSO: precio, cliente, orden de pedido, revisión, empaque y despacho. Después, la
          venta en el local y el surtido desde Bodega. Cada paso entra con el usuario que corresponde.
        </p>
        <section className="live-control">
          {live ? (
            <>
              <div>
                <strong>
                  Demo en vivo activa · {done} de {total} pasos registrados
                </strong>
                <progress max={total} value={done} />
                <small>
                  Tus datos anteriores están respaldados en este navegador.
                  {order && ` Pedido de la demo: ${order.id} · ${order.client} · ${order.status}.`}
                </small>
              </div>
              <div className="production-actions">
                <button
                  className="wk-btn"
                  onClick={() => {
                    if (
                      window.confirm?.(
                        '¿Reiniciar la demo en vivo? Se borra lo registrado durante la demo; tus datos anteriores siguen respaldados.',
                      ) !== false
                    )
                      dispatch({ type: 'OPS_LIVE_START' });
                  }}
                >
                  <RotateCcw size={16} />
                  Reiniciar demo
                </button>
                <button
                  className="wk-btn"
                  onClick={() => {
                    dispatch({ type: 'OPS_PRACTICE_END' });
                    setRole(null);
                    navigate('/demo/operations');
                  }}
                >
                  <LogOut size={16} />
                  Volver a mis datos
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <strong>Prepara la demo antes de empezar</strong>
                <small>
                  Respalda los datos de este navegador y carga los datos de demostración: inventario ilustrativo de
                  Bodega, artículos y precios de las fotos de los locales y los 737 cortes reales de 2026.
                </small>
              </div>
              <button
                className="wk-btn primary"
                onClick={() => {
                  dispatch({ type: 'OPS_LIVE_START' });
                }}
              >
                <Play size={16} />
                Preparar demo en vivo
              </button>
            </>
          )}
        </section>
        <ol className="live-steps">
          {liveSteps.map((s, i) => {
            const ok = live && isDone(s, ops, live),
              current = live?.step === i;
            return (
              <li key={s.title} className={`${ok ? 'is-done' : ''} ${current ? 'is-current' : ''}`}>
                <b>{ok ? <Check size={18} /> : i + 1}</b>
                <div>
                  <small>
                    {s.area}
                    {s.user && ` · entra como ${userById(s.user).name}`}
                  </small>
                  <h2>{s.title}</h2>
                  <p>
                    <strong>Muestra:</strong> {s.show}
                  </p>
                  <p>
                    <strong>Di:</strong> {s.say}
                  </p>
                  {i === liveSteps.length - 1 && (
                    <div className="live-next">
                      <h3>Del board · relacionado con Ventas</h3>
                      <ul>
                        {boardItems.map(([st, t]) => (
                          <li key={t}>
                            <span className={`live-tag ${st.replace(/\s/g, '-').toLowerCase()}`}>{st}</span>
                            {t}
                          </li>
                        ))}
                      </ul>
                      <h3>Preguntas para hacerle hoy a Ventas</h3>
                      <ol>
                        {liveQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
                {(s.user || s.href) && (
                  <div className="live-actions">
                    <button className="wk-btn primary" disabled={!live} onClick={() => open(i)}>
                      {s.user ? `Abrir como ${userById(s.user).name.replace('Crazy Kids · ', '')}` : 'Abrir'}
                      <ArrowRight size={16} />
                    </button>
                    {s.also && (
                      <button className="wk-btn" disabled={!live} onClick={() => open(i, s.also)}>
                        {s.also.label}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <p className="wk-caption">
          Demo local en este navegador, sin servidor. Clave de demostración de todos los usuarios: 1234. Los inventarios
          de Bodega, los clientes y los pedidos de ejemplo son ilustrativos. Los precios de los locales salen de las
          pantallas de FacturPOS del 11 de noviembre.
        </p>
      </main>
    </div>
  );
}

// Franja dentro de cada área mientras la demo en vivo está activa.
export function LiveBanner() {
  const { ops, live, open, navigate, setRole } = useLive(),
    i = live?.step || 0,
    step = liveSteps[i],
    next = liveSteps[i + 1];
  return (
    <section className="operations-tour live-banner" aria-label="Demo en vivo de Ventas">
      <div className="tour-intro">
        <strong>
          En vivo · Ventas · paso {i + 1} de {liveSteps.length}
          {step.done && isDone(step, ops, live) ? ' · registrado' : ''}
        </strong>
        <p>
          <b>{step.title}.</b> {step.show}
        </p>
      </div>
      <div className="production-actions">
        <button
          className="wk-btn"
          onClick={() => {
            setRole(null);
            navigate('/demo/operations/envivo');
          }}
        >
          Ver el guion
        </button>
        {next && (
          <button className="wk-btn primary" onClick={() => open(i + 1)}>
            Siguiente: {next.title}
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </section>
  );
}

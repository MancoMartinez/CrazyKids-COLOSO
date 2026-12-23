import Operations from './Operations.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from './store.js';
import { conServidor } from './servidor/modo.js';
import { playSound } from './sound.js';
import { JourneyGuide, CleanState } from './JourneyGuide.jsx';
import icon from './assets/ck-icon.png';
import { WorkspaceHeader, WorkspaceRail } from './WorkspaceChrome.jsx';
import { FlowPreview } from './FlowVisual.jsx';
import FlowExperience from './FlowExperience.jsx';
import {
  LayoutDashboard,
  MessageCircle,
  ShoppingBag,
  ClipboardList,
  Truck,
  RotateCcw,
  BarChart3,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Search,
  Plus,
  Minus,
  Shirt,
  Baby,
  Clock3,
  CheckCircle2,
  Send,
  PackageCheck,
  MapPin,
  UserRound,
  Bell,
  X,
  RefreshCw,
  Download,
  CircleHelp,
  Menu,
  Eraser,
  Play,
} from 'lucide-react';
import { Button, Tag, Modal } from './ui.jsx';
import {
  initialState,
  demoReducer,
  readStored,
  saveStored,
  products,
  currentProducts,
  cartSummary,
  commercialStage,
  stages,
  journey,
  money,
  number,
} from './model.js';
import { Management, Integrations } from './Management.jsx';
import CatalogShowroom, { focusPhoto } from './CatalogShowroom.jsx';
import CintaMetrica3D from './CintaMetrica3D.jsx';

const views = [
  ['overview', 'Resumen', LayoutDashboard],
  ['inbox', 'Conversaciones', MessageCircle],
  ['catalog', 'Catálogo', ShoppingBag],
  ['orders', 'Pedidos', ClipboardList],
  ['logistics', 'Despachos', Truck],
  ['retention', 'Recompra', RotateCcw],
  ['reports', 'Resultados', BarChart3],
  ['management', 'Equipo y catálogo', UserRound],
  ['integrations', 'Integraciones', PackageCheck],
  ['operations', 'Operación interna', PackageCheck],
];
const goto = (view) => {
  location.hash = `/demo/${view}`;
};

export default function Demo({ view, onSearch }) {
  const state = useStore((s) => s.demo),
    dispatch = useStore((s) => s.dispatch);
  const [modal, setModal] = useState(null);
  const [menu, setMenu] = useState(false);
  const revision = useStore((s) => s.demoRevision);
  useEffect(() => {
    setMenu(false);
  }, [view]);
  useEffect(() => {
    if (!menu) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const close = (e) => {
      if (e.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', close);
    document.querySelector('.demo-sidebar.is-open nav button')?.focus();
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', close);
      document.querySelector('.mobile-nav-toggle')?.focus();
    };
  }, [menu]);
  const [toast, setToast] = useState('');
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    if (!conServidor) setPersisted(saveStored('ck-demo-v1', state));
  }, [state]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const current = journey[state.step];
  function act(action, message, nextView) {
    const before = useStore.getState().demo;
    dispatch(action);
    if (useStore.getState().demo !== before) playSound('success');
    if (message) setToast(message);
    if (nextView) goto(nextView);
  }
  function restart(empty) {
    dispatch({ type: empty ? 'CLEAR' : 'RESET' });
    setModal(null);
    setMenu(false);
    setToast(
      empty
        ? 'Demo vacía. Inicia un contacto cuando estés listo.'
        : 'Recorrido reiniciado. Puedes comenzar otra explicación.',
    );
    playSound('reset');
    goto('overview');
  }
  const shared = { state, dispatch, act, setModal };
  const content = {
    overview: <Overview {...shared} />,
    inbox: <Inbox {...shared} />,
    catalog: <Catalog {...shared} />,
    orders: <Orders {...shared} />,
    logistics: <Logistics {...shared} />,
    retention: <Retention {...shared} />,
    reports: <Reports {...shared} />,
    management: <Management {...shared} />,
    integrations: <Integrations {...shared} />,
    flow: <FlowExperience />,
  };
  const orderedViews = [
    views[1],
    views[2],
    views[3],
    views[4],
    views[5],
    views[6],
    views[7],
    views[8],
    views[9],
    views[0],
  ];
  if (view === 'operations') return <Operations persisted={persisted} />;
  return (
    <div className="demo-layout">
      <WorkspaceHeader
        onSearch={onSearch}
        onReset={() => setModal('reset')}
        menu={menu}
        onMenu={() => setMenu(!menu)}
      />
      {menu && <button className="sidebar-scrim" aria-label="Cerrar navegación" onClick={() => setMenu(false)} />}
      <WorkspaceRail
        views={orderedViews}
        view={view}
        menu={menu}
        onNavigate={(id) => {
          setMenu(false);
          goto(id);
        }}
        onHelp={() => setModal('help')}
      />
      <div className="demo-main">
        {!state.empty && view !== 'flow' && view !== 'operations' && <JourneyGuide state={state} />}
        <div className="workspace-breadcrumb" aria-hidden="true">
          {views.find((v) => v[0] === view)?.[1]}
        </div>
        <AnimatePresence mode="wait">
          <motion.main
            id="main"
            tabIndex={-1}
            className={`demo-content workspace-${view}`}
            key={`${view}-${revision}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            {state.empty && view !== 'flow' ? (
              <CleanState
                onStart={() => {
                  dispatch({ type: 'START' });
                  playSound('success');
                  goto('inbox');
                }}
              />
            ) : (
              content[view] || content.overview
            )}
          </motion.main>
        </AnimatePresence>
        <footer className="workspace-disclosure">Datos de ejemplo. Sin mensajes ni pagos reales.</footer>
        {!persisted && (
          <p className="storage-warning">
            El navegador bloqueó el guardado local. Conserva esta pestaña abierta para mantener el recorrido.
          </p>
        )}
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          {toast}
          <button aria-label="Cerrar aviso" onClick={() => setToast('')}>
            <X size={15} />
          </button>
        </div>
      )}
      {modal && (
        <Modal
          title={modal === 'reset' ? 'Reiniciar la demostración' : 'Explora el recorrido'}
          onClose={() => setModal(null)}
        >
          {modal === 'reset' ? (
            <>
              <p>Prepara una nueva explicación. Elige cómo quieres empezar.</p>
              <div className="reset-options">
                <button aria-label="Reiniciar demo" onClick={() => restart(false)}>
                  <span>
                    <RefreshCw size={21} />
                  </span>
                  <div>
                    <strong>Reiniciar demo</strong>
                    <small>
                      Vuelve al primer contacto con Valentina. Restablece pedidos, inventario y ajustes del ejemplo.
                    </small>
                  </div>
                  <ArrowRight size={18} />
                </button>
                <button aria-label="Limpiar demo" onClick={() => restart(true)}>
                  <span>
                    <Eraser size={21} />
                  </span>
                  <div>
                    <strong>Limpiar demo</strong>
                    <small>
                      Deja el espacio sin contactos ni movimientos. Inicia el mismo ejemplo cuando estés listo.
                    </small>
                  </div>
                  <ArrowRight size={18} />
                </button>
              </div>
              <p className="fine-print">
                Ambas opciones borran el recorrido local. Conservan la propuesta, la calculadora y las preferencias de
                apariencia y sonido.
              </p>
              <Button variant="secondary" icon={false} onClick={() => setModal(null)}>
                Conservar recorrido
              </Button>
            </>
          ) : (
            <>
              <p>Usa la guía de la parte superior para completar una venta. Explora cada módulo desde el menú.</p>
              <div className="help-steps">
                <p>
                  <strong>1.</strong> Completa el perfil y comparte el catálogo.
                </p>
                <p>
                  <strong>2.</strong> Arma una curva. Envía y cotiza el pedido.
                </p>
                <p>
                  <strong>3.</strong> Confirma, verifica el pago y prepara el despacho.
                </p>
                <p>
                  <strong>4.</strong> Registra la entrega y repite la compra.
                </p>
              </div>
              <p className="fine-print">
                Las etiquetas identifican capacidades existentes y propuestas. Todas las acciones simulan el flujo sin
                contactar a clientes.
              </p>
              <Button
                onClick={() => {
                  setModal(null);
                  goto(current.view);
                }}
              >
                Continuar recorrido
              </Button>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
function PageTitle({ label, title, description, children }) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
function EmptyGate({ icon: Icon = ClipboardList, title, text, state }) {
  return (
    <div className="empty-gate">
      <span>
        <Icon size={32} strokeWidth={1.3} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      <Button onClick={() => goto(journey[state.step].view)}>Continuar recorrido</Button>
    </div>
  );
}
function History({ state, limit }) {
  return (
    <div className="history">
      {!state.history.length ? (
        <p className="muted">Completa el primer contacto para comenzar la bitácora.</p>
      ) : (
        [...state.history]
          .reverse()
          .slice(0, limit)
          .map((event, i) => (
            <div className="history-event" key={event.id}>
              <span className={`event-dot ${i === 0 ? 'latest' : ''}`} />
              <div>
                <p>{event.title}</p>
                <small>
                  {event.actor} ·{' '}
                  {new Date(event.time).toLocaleTimeString('es-CO', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
              </div>
            </div>
          ))
      )}
    </div>
  );
}
function Stats({ state }) {
  const value = state.order?.total || 0;
  return (
    <div className="stats-row">
      {[
        [
          'Venta confirmada',
          money(state.step >= 6 ? value : 0),
          state.step >= 6 ? 'Pago verificado por el asesor' : 'Completa la verificación del pago',
        ],
        [
          'Pedido en seguimiento',
          money(state.step >= 3 && state.step < 6 ? value : state.repeat?.total || 0),
          state.repeat ? 'Nueva solicitud por validar' : 'Valor abierto del recorrido',
        ],
        [
          'Unidades entregadas',
          number(state.step >= 9 ? state.order.units : 0),
          state.step >= 9 ? 'Entrega confirmada' : 'Registra preparación y entrega',
        ],
        ['Clientes con recompra', state.step >= 10 ? '1' : '0', 'Intención de recompra en la demo'],
      ].map(([label, val, note], i) => (
        <div className="stat" key={label}>
          <span>
            {label}
            {i === 0 && <span className="stat-dot" />}
          </span>
          <strong>{val}</strong>
          <small>{note}</small>
        </div>
      ))}
    </div>
  );
}
function Overview({ state }) {
  const [query, setQuery] = useState('');
  const stage = commercialStage(state);
  return (
    <>
      <PageTitle
        label="TU OPERACIÓN, EN UN LUGAR"
        title="Cada pedido tiene un siguiente paso"
        description="Consulta la cartera y continúa donde el cliente te necesita."
      >
        <Tag tone="green">Sesión de demostración</Tag>
      </PageTitle>
      <Stats state={state} />
      <div className="overview-grid">
        <section className="panel pipeline-panel">
          <div className="panel-heading">
            <div>
              <h2>Tu cartera comercial</h2>
              <p>Sigue la tienda del recorrido en las siete etapas.</p>
            </div>
            <label className="search-input">
              <Search size={15} />
              <input
                aria-label="Buscar tienda"
                placeholder="Buscar tienda"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="pipeline-track">
            {stages.map((name, i) => (
              <div className={`pipeline-step ${stage === i ? 'active' : ''} ${stage > i ? 'past' : ''}`} key={name}>
                <span>{stage > i ? <Check size={12} /> : i + 1}</span>
                <small>{name}</small>
              </div>
            ))}
          </div>
          {state.profile.store.toLowerCase().includes(query.toLowerCase()) ? (
            <button
              className="lead-card"
              onClick={() => goto(state.step < 2 ? 'inbox' : state.step < 3 ? 'catalog' : 'orders')}
            >
              <span className="avatar lilac">PP</span>
              <div>
                <strong>{state.profile.store}</strong>
                <span>
                  {state.profile.name} · {state.profile.city}
                </span>
              </div>
              <Tag>{stages[stage]}</Tag>
              <strong>{money(state.order?.total || 0)}</strong>
              <ArrowUpRight size={18} />
            </button>
          ) : (
            <p className="no-results">Ninguna tienda coincide con «{query}».</p>
          )}
          <div className="pipeline-bottom">
            <span>
              <span className="small-dot" />1 tienda de ejemplo
            </span>
            <span>Frío y perdido funcionan como salidas del embudo.</span>
          </div>
        </section>
        <section className="next-action">
          <div className="data-top">
            <span className="eyebrow">PRIORIDAD DEL MOMENTO</span>
            <Clock3 size={19} />
          </div>
          <h2>{journey[state.step].title}</h2>
          <p>{journey[state.step].benefit}</p>
          <Tag tone="neutral">{journey[state.step].status}</Tag>
          <Button variant="dark" onClick={() => goto(journey[state.step].view)}>
            Continuar con {state.profile.name}
          </Button>
        </section>
      </div>
      <div className="overview-bottom">
        <section className="panel">
          <div className="panel-heading">
            <h2>Actividad del recorrido</h2>
            <Tag tone="neutral">Bitácora</Tag>
          </div>
          <History state={state} limit={4} />
        </section>
        <section className="benefit-note">
          <span className="eyebrow">PARA DIRECCIÓN</span>
          <h2>
            Lee el movimiento.
            <br />
            <em>Decide la acción.</em>
          </h2>
          <p>Consulta quién atendió, qué compró la tienda y qué falta para completar la entrega.</p>
          <button className="text-button" onClick={() => goto('reports')}>
            Consultar resultados <ArrowRight size={16} />
          </button>
        </section>
      </div>
    </>
  );
}
function Inbox({ state, act, dispatch }) {
  const [mobilePane, setMobilePane] = useState('chat');
  const [question, setQuestion] = useState(null);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const chatBody = useRef(null);
  useEffect(() => {
    if (chatBody.current) chatBody.current.scrollTop = chatBody.current.scrollHeight;
  }, [state.step, messages, question]);
  function send() {
    if (!draft.trim()) return;
    setMessages([...messages, draft.trim()]);
    setDraft('');
  }
  const valid = state.profile.name.trim() && state.profile.store.trim() && state.profile.city.trim();
  return (
    <>
      <h1 className="sr-only">Conversaciones</h1>
      <div className="inbox-mobile-tabs" aria-label="Panel del contacto">
        <button aria-pressed={mobilePane === 'chat'} onClick={() => setMobilePane('chat')}>
          Conversación
        </button>
        <button aria-pressed={mobilePane === 'profile'} onClick={() => setMobilePane('profile')}>
          Ficha del cliente{state.step === 0 && <span>Por completar</span>}
        </button>
      </div>
      <div className="inbox-layout" data-pane={mobilePane}>
        <section className="chat">
          <header>
            <span className="avatar lilac">{state.profile.name.charAt(0)}</span>
            <div>
              <strong>{state.profile.name}</strong>
              <small>{state.profile.store}</small>
            </div>
            <Tag tone="green">WhatsApp demo</Tag>
          </header>
          <div className="chat-body" ref={chatBody}>
            <span className="chat-day">Hoy</span>
            <div className="bubble received">
              Hola, quiero conocer el catálogo para mi tienda.
              <small>09:41</small>
            </div>
            <div className="bubble sent">
              Hola, {state.profile.name}. Completemos los datos de tu tienda para continuar.
              <small>
                09:41 <Check size={12} />
              </small>
            </div>
            {state.step >= 1 && (
              <>
                <div className="bubble received">
                  Soy {state.profile.name}, de {state.profile.store} en {state.profile.city}. Compro al por mayor. Lo
                  necesito {state.profile.urgency.toLowerCase()}.<small>09:42</small>
                </div>
                <div className="chat-event">
                  <CheckCircle2 size={12} />
                  El bot creó la ficha y avisó a la asesora.
                </div>
                <div className="bubble sent">
                  Hola, {state.profile.name}. Soy {state.owner}. Te acompaño con tu pedido mayorista.
                  <small>
                    09:43 <Check size={12} />
                  </small>
                </div>
              </>
            )}
            {state.step >= 2 && (
              <div className="bubble sent catalog-message">
                Abre el catálogo de tu tienda. Elige las cantidades por talla y color.
                <button onClick={() => goto('catalog')}>
                  <ShoppingBag size={19} />
                  <span>
                    <strong>Catálogo de {state.profile.store}</strong>
                    <small>Referencias, tallas y pedido</small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              </div>
            )}
            {state.step >= 3 && (
              <div className="bubble received">
                Envié el pedido {state.order.code}. Incluye {state.order.units} prendas por {money(state.order.total)}.
              </div>
            )}
            {state.step >= 8 && (
              <div className="bubble sent">
                Tu pedido va en camino. Consulta la guía {state.tracking} de {state.carrier}.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className="bubble sent">
                {m}
                <small>Mensaje local de ejemplo</small>
              </div>
            ))}
            {question && (
              <>
                <div className="bubble received">
                  {question === 'status' ? '¿Cómo va mi pedido?' : 'Quiero repetir mi última compra.'}
                </div>
                <div className="bubble sent">
                  {question === 'status'
                    ? state.order
                      ? `Pedido ${state.order.code}. ${state.step >= 9 ? 'Entrega confirmada.' : state.step >= 8 ? `En camino. Guía ${state.tracking}.` : state.step >= 7 ? 'En preparación.' : state.step >= 6 ? 'Pago registrado.' : 'En atención comercial.'}`
                      : 'Primero arma tu pedido en el catálogo.'
                    : state.step >= 9
                      ? 'Encontré tu último pedido. Abre Recompra para solicitarlo otra vez.'
                      : 'Completa la primera entrega para repetir el pedido.'}
                  <small>Consulta propuesta</small>
                </div>
              </>
            )}
          </div>
          <div className="chat-quick">
            <button onClick={() => setQuestion('status')}>Consultar pedido</button>
            <button onClick={() => setQuestion('repeat')}>Repetir compra</button>
          </div>
          <form
            className="chat-compose"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              aria-label="Escribir mensaje demo"
              placeholder="Escribe un mensaje de ejemplo"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button aria-label="Agregar mensaje a la demo" disabled={!draft.trim()}>
              <Send size={17} />
            </button>
          </form>
          {state.step === 0 && (
            <button className="mobile-profile-action" onClick={() => setMobilePane('profile')}>
              Revisa la ficha para continuar
              <ArrowRight size={17} />
            </button>
          )}
        </section>
        <aside className="inbox-context">
          <ContactCard state={state} act={act} dispatch={dispatch} />
          <FlowPreview />
        </aside>
      </div>
    </>
  );
}

function ContactCard({ state, act, dispatch }) {
  const [editing, setEditing] = useState(false);
  const valid = state.profile.name.trim() && state.profile.store.trim() && state.profile.city.trim();
  return (
    <section className="contact-detail">
      <div className="panel-heading">
        <h2>Ficha del cliente</h2>
        {state.step === 0 && (
          <button className="edit-profile" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            <UserRound size={17} />
            {editing ? 'Cerrar' : 'Editar'}
          </button>
        )}
      </div>
      {editing ? (
        <div className="contact-fields">
          {[
            ['name', 'Nombre'],
            ['store', 'Tienda'],
            ['city', 'Ciudad'],
          ].map(([key, label]) => (
            <label key={key}>
              <span>{label}</span>
              <input
                value={state.profile[key]}
                maxLength={50}
                onChange={(e) => dispatch({ type: 'PROFILE', key, value: e.target.value })}
              />
            </label>
          ))}
          <label>
            <span>Tipo de compra</span>
            <select
              value={state.profile.type}
              onChange={(e) =>
                dispatch({
                  type: 'PROFILE',
                  key: 'type',
                  value: e.target.value,
                })
              }
            >
              <option>Mayorista</option>
              <option>Por unidad</option>
            </select>
          </label>
          <label>
            <span>Historial de compra</span>
            <select
              value={state.profile.returning}
              onChange={(e) =>
                dispatch({
                  type: 'PROFILE',
                  key: 'returning',
                  value: e.target.value,
                })
              }
            >
              <option>Primera compra</option>
              <option>Ya compró antes</option>
            </select>
          </label>
          <label>
            <span>Cuándo necesita el pedido</span>
            <select
              value={state.profile.urgency}
              onChange={(e) =>
                dispatch({
                  type: 'PROFILE',
                  key: 'urgency',
                  value: e.target.value,
                })
              }
            >
              <option>Esta semana</option>
              <option>Este mes</option>
              <option>Solo consulta</option>
            </select>
          </label>
        </div>
      ) : (
        <dl className="profile-summary">
          <div>
            <dt>
              <ShoppingBag size={21} />
              Tienda
            </dt>
            <dd>{state.profile.store}</dd>
          </div>
          <div>
            <dt>
              <MapPin size={21} />
              Ciudad
            </dt>
            <dd>{state.profile.city}</dd>
          </div>
          <div>
            <dt>
              <Shirt size={21} />
              Tipo de compra
            </dt>
            <dd>{state.profile.type}</dd>
          </div>
          <div>
            <dt>
              <UserRound size={21} />
              Perfil
            </dt>
            <dd className={state.step === 0 ? 'profile-pending' : 'profile-complete'}>
              {state.step === 0 ? 'Por completar' : 'Completo'}
              {state.step > 0 && <CheckCircle2 size={16} />}
            </dd>
          </div>
        </dl>
      )}
      {state.profile.type === 'Por unidad' ? (
        <p className="inline-notice">Selecciona Mayorista en Editar para continuar el recorrido comercial.</p>
      ) : state.step === 0 ? (
        <Button
          disabled={!valid}
          onClick={() => {
            act({ type: 'QUALIFY' }, 'Perfil completo. La asesora recibió el contexto.');
            setEditing(false);
          }}
        >
          Completar perfil
        </Button>
      ) : state.step === 1 ? (
        <Button onClick={() => act({ type: 'SHARE' }, 'Catálogo personal compartido en la conversación.')}>
          Compartir catálogo
        </Button>
      ) : (
        <Button onClick={() => goto('catalog')}>Abrir catálogo</Button>
      )}
      {state.step >= 2 && (
        <button className="context-next" onClick={() => goto(journey[state.step].view)}>
          {journey[state.step].title}
          <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}

function Catalog({ state, dispatch, act }) {
  const [selected, setSelected] = useState(products[0].id);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const catalog = currentProducts(state);
  const summary = state.step > 2 ? state.order : cartSummary(state.cart, catalog);
  const product = catalog.find((p) => p.id === selected);
  const editable = state.step === 2;
  const filtered = catalog.filter(
    (p) =>
      (category === 'Todas' || p.category === category) &&
      `${p.name} ${p.id}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        label="VISTA DEL CLIENTE"
        title={`El catálogo de ${state.profile.store}`}
        description="Selecciona una referencia. Distribuye la curva entre tallas y colores."
      >
        <Tag tone="green">Motor existente</Tag>
      </PageTitle>
      <CintaMetrica3D />
      <CatalogShowroom
        product={catalog.find((p) => p.id === 'CK-1210')}
        stock={state.stock['CK-1210']}
        onChoose={() => {
          setSelected('CK-1210');
          setCategory('Todas');
          setQuery('');
          requestAnimationFrame(() =>
            document.querySelector('.matrix')?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              block: 'center',
            }),
          );
        }}
      />
      <div className="catalog-welcome">
        <div>
          <ShoppingBag size={24} />
          <span>
            Hola, {state.profile.name}.<strong>Arma el próximo pedido de tu tienda.</strong>
          </span>
        </div>
        <span>Precios y referencias de muestra · COP</span>
      </div>
      {state.step < 2 && (
        <div className="inline-notice horizontal">
          Explora las referencias. Completa el perfil y comparte el catálogo para armar el pedido.
          <button className="text-button" onClick={() => goto('inbox')}>
            Ir a la conversación <ArrowRight size={14} />
          </button>
        </div>
      )}
      {state.step > 2 && (
        <div className="inline-notice horizontal">
          El pedido {state.order.code} conserva las cantidades y los precios de este envío.
          <button className="text-button" onClick={() => goto('orders')}>
            Ver pedido <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div className="catalog-layout">
        <div>
          <div className="catalog-filters">
            <div>
              {['Todas', 'Básicos', 'Conjuntos', 'Bebé'].map((c) => (
                <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
                  {c}
                </button>
              ))}
            </div>
            <label className="search-input">
              <Search size={14} />
              <input
                aria-label="Buscar referencia"
                placeholder="Buscar referencia"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="product-grid">
            {filtered.map((p) => {
              const Icon = p.icon === 'baby' ? Baby : Shirt;
              return (
                <button
                  className={`product-card ${selected === p.id ? 'selected' : ''}`}
                  key={p.id}
                  onClick={() => setSelected(p.id)}
                >
                  <div className="product-art" style={{ background: p.tint }}>
                    <span>{p.category}</span>
                    <>
                      {p.id === 'CK-1210' ? (
                        <img
                          className="focus-product-photo"
                          src={focusPhoto}
                          alt="Conjunto Focus, fotografía real de la colección"
                        />
                      ) : (
                        <Icon size={76} strokeWidth={0.8} />
                      )}
                    </>
                    <small>{p.id === 'CK-1210' ? 'Colección Focus · foto real' : 'Foto por cargar'}</small>
                    {summary.lines.find((l) => l.id === p.id) && (
                      <span className="product-count">{summary.lines.find((l) => l.id === p.id).units} u.</span>
                    )}
                  </div>
                  <div className="product-info">
                    <span>{p.id}</span>
                    <h3>{p.name}</h3>
                    <strong>
                      {money(p.price)}
                      <small> / unidad</small>
                    </strong>
                  </div>
                </button>
              );
            })}
            {!filtered.length && <p className="no-results">Ninguna referencia coincide. Ajusta la búsqueda.</p>}
          </div>
          <section className="matrix panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">{product.id}</span>
                <h2>{product.name}</h2>
              </div>
              <Tag tone="neutral">Curva mínima: {product.min} unidades</Tag>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Color / Talla</th>
                    {product.sizes.map((size) => (
                      <th key={size}>{size}</th>
                    ))}
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {product.colors.map((color) => (
                    <tr key={color}>
                      <th>
                        <span
                          className="color-swatch"
                          style={{
                            background: {
                              Blanco: '#fff',
                              Rosa: '#e8bfd0',
                              Marino: '#33445f',
                              Verde: '#99ae83',
                              Marfil: '#e9e4d6',
                              Celeste: '#accddd',
                            }[color],
                          }}
                        />
                        {color}
                      </th>
                      {product.sizes.map((size) => {
                        const key = `${product.id}|${color}|${size}`;
                        return (
                          <td key={size}>
                            <input
                              type="number"
                              aria-label={`${product.id} ${color} talla ${size}`}
                              min="0"
                              max="99"
                              value={state.cart[key] || 0}
                              disabled={!editable}
                              onChange={(e) =>
                                dispatch({
                                  type: 'QUANTITY',
                                  key,
                                  value: e.target.value,
                                })
                              }
                            />
                          </td>
                        );
                      })}
                      <td className="row-total">
                        {product.sizes.reduce(
                          (sum, size) => sum + (state.cart[`${product.id}|${color}|${size}`] || 0),
                          0,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="matrix-footer">
              <span>Suma todas las tallas y colores de la referencia.</span>
              <button
                className="text-button small"
                disabled={!editable}
                onClick={() => dispatch({ type: 'FILL_CURVE', id: product.id })}
              >
                <Plus size={14} /> Cargar curva mínima
              </button>
            </div>
          </section>
        </div>
        <aside className="cart panel">
          <div className="panel-heading">
            <h2>Tu pedido</h2>
            <span className="bag-count">{summary.units}</span>
          </div>
          {summary.lines.length ? (
            summary.lines.map((line) => (
              <div className="cart-line" key={line.id}>
                <span>
                  {line.name}
                  <small>
                    {line.units} unidades · {line.id}
                  </small>
                </span>
                <strong>{money(line.total)}</strong>
              </div>
            ))
          ) : (
            <div className="empty-cart">
              <ShoppingBag size={28} strokeWidth={1} />
              <p>
                Agrega cantidades
                <br />
                en la tabla de tallas.
              </p>
            </div>
          )}
          {summary.missing.map((line) => (
            <p className="validation-error" key={line.id} role="status">
              Completa {line.min - line.units} unidades de {line.id} para alcanzar la curva.
            </p>
          ))}
          <div className="cart-total">
            <span>Total de prendas</span>
            <strong data-testid="cart-total">{money(summary.total)}</strong>
          </div>
          <p className="fine-print">
            Confirma disponibilidad, flete e impuestos aplicables con el asesor antes del pago.
          </p>
          <Button
            disabled={!editable || !summary.valid}
            onClick={() => act({ type: 'ORDER' }, 'Pedido CK-D2048 registrado. El CRM marcó interesado.', 'orders')}
          >
            {state.step > 2 ? 'Pedido registrado' : 'Enviar pedido'}
          </Button>
          <div className="cart-benefit">
            <CheckCircle2 size={16} />
            <p>El asesor recibe el detalle exacto de la curva que elegiste.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
function Orders({ state, act }) {
  const [verified, setVerified] = useState(false);
  const [tab, setTab] = useState('detail');
  if (state.step < 3)
    return (
      <>
        <PageTitle label="GESTIÓN COMERCIAL" title="Convierte el pedido en una venta" />
        <EmptyGate
          state={state}
          title="El primer pedido empieza en el catálogo"
          text="Completa una curva y envía el pedido. El CRM reunirá aquí su detalle y sus movimientos."
        />
      </>
    );
  const status =
    state.step === 3
      ? 'Por cotizar'
      : state.step === 4
        ? 'Cotización enviada'
        : state.step === 5
          ? 'Pendiente de pago'
          : 'Pago registrado';
  return (
    <>
      <PageTitle
        label="GESTIÓN COMERCIAL"
        title={`Pedido ${state.order.code}`}
        description={`${state.profile.store} · ${state.profile.city} · ${state.owner}`}
      >
        <Tag tone={state.step >= 6 ? 'green' : 'violet'}>{status}</Tag>
      </PageTitle>
      <div className="order-layout">
        <section className="panel order-detail">
          <div className="order-summary">
            <div>
              <span>Valor de las prendas</span>
              <strong>{money(state.order.total)}</strong>
            </div>
            <div>
              <span>Unidades</span>
              <strong>{state.order.units}</strong>
            </div>
            <div>
              <span>Etapa del cliente</span>
              <Tag>{stages[commercialStage(state)]}</Tag>
            </div>
          </div>
          <div className="inner-tabs">
            <button className={tab === 'detail' ? 'active' : ''} onClick={() => setTab('detail')}>
              Detalle del pedido
            </button>
            <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>
              Historial <span>{state.history.length}</span>
            </button>
          </div>
          {tab === 'detail' ? (
            <div className="order-lines">
              {state.order.lines.map((line) => (
                <article key={line.id}>
                  <div className="order-line-head">
                    <span className="product-mini" style={{ background: line.tint }}>
                      <Shirt size={26} strokeWidth={1} />
                    </span>
                    <div>
                      <strong>{line.name}</strong>
                      <small>
                        {line.id} · {money(line.price)} por unidad
                      </small>
                    </div>
                    <strong>{money(line.total)}</strong>
                  </div>
                  <div className="size-breakdown">
                    {line.entries
                      .filter(([, q]) => q > 0)
                      .map(([key, q]) => (
                        <span key={key}>
                          {key.split('|')[1]} / Talla {key.split('|')[2]}
                          <b>{q} u.</b>
                        </span>
                      ))}
                  </div>
                </article>
              ))}
              <p className="fine-print">
                El pedido conserva una copia del precio por referencia. Confirma flete e impuestos aplicables en la
                cotización real.
              </p>
            </div>
          ) : (
            <div className="order-history">
              <History state={state} />
            </div>
          )}
        </section>
        <aside className="order-action panel">
          <span className="eyebrow">SIGUIENTE ACCIÓN</span>
          <h2>
            {state.step === 3
              ? 'Revisa y cotiza'
              : state.step === 4
                ? 'Registra la aceptación'
                : state.step === 5
                  ? 'Comprueba el ingreso'
                  : 'Continúa con la entrega'}
          </h2>
          <p>
            {state.step === 3
              ? 'Confirma las referencias y su disponibilidad antes de compartir el total con la tienda.'
              : state.step === 4
                ? 'Confirma el pedido cuando la tienda acepte la cotización.'
                : state.step === 5
                  ? 'Verifica el pago en la cuenta de Crazy Kids. Registra la venta después de comprobarlo.'
                  : 'El pago ya figura en la bitácora. Entrega el pedido a operaciones para preparar las prendas.'}
          </p>
          {state.step === 3 && (
            <Button onClick={() => act({ type: 'QUOTE' }, 'Cotización registrada. La etapa comercial avanzó.')}>
              Enviar cotización
            </Button>
          )}
          {state.step === 4 && (
            <>
              <Button
                onClick={() => act({ type: 'CONFIRM' }, 'Pedido confirmado. El cliente pasó a pendiente de pago.')}
              >
                Confirmar pedido
              </Button>
              <div className="scenario-branch">
                <span className="eyebrow">EXPLORA OTRA SITUACIÓN</span>
                <button
                  className="text-button small"
                  disabled={state.quoteWaiting}
                  onClick={() => act({ type: 'WAIT' }, 'Avanzaron 48 horas simuladas. La cotización sigue abierta.')}
                >
                  <Clock3 size={14} />
                  Simular 48 h sin respuesta
                </button>
                {state.quoteWaiting && (
                  <>
                    <p className="inline-notice">La cotización lleva 48 horas sin respuesta.</p>
                    <button
                      className="text-button small"
                      disabled={!state.automation.quote || !state.consent || state.reminder}
                      onClick={() =>
                        act({ type: 'REMIND' }, 'Recordatorio simulado. El historial conserva el seguimiento.')
                      }
                    >
                      {state.reminder ? 'Recordatorio registrado' : 'Simular recordatorio'}
                    </button>
                    {(!state.automation.quote || !state.consent) && (
                      <p className="fine-print">Activa la regla y el permiso de contacto en Recompra.</p>
                    )}
                    <p className="fine-print">
                      Regla propuesta. El contacto fuera de la ventana de atención requiere una plantilla aprobada y
                      permiso del cliente.
                    </p>
                  </>
                )}
              </div>
            </>
          )}
          {state.step === 5 && (
            <>
              <label className="verify-check">
                <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
                <span>Verifiqué el ingreso en este escenario de ejemplo.</span>
              </label>
              <Button
                disabled={!verified}
                onClick={() => act({ type: 'PAY', verified }, 'Pago verificado. Venta exitosa registrada.')}
              >
                Registrar pago
              </Button>
            </>
          )}
          {state.step >= 6 && <Button onClick={() => goto('logistics')}>Abrir despacho</Button>}
          <div className="human-control">
            <UserRound size={17} />
            <span>
              Responsable<strong>{state.owner} · Asesor</strong>
            </span>
          </div>
          <Tag tone="neutral">{state.step >= 6 ? 'Continuidad propuesta' : 'Base existente'}</Tag>
        </aside>
      </div>
    </>
  );
}
function Logistics({ state, dispatch, act }) {
  if (state.step < 6)
    return (
      <>
        <PageTitle label="OPERACIONES" title="Entrega con trazabilidad">
          <Tag>Propuesta</Tag>
        </PageTitle>
        <EmptyGate
          state={state}
          icon={Truck}
          title="El pago habilita la preparación"
          text="Completa la cotización y registra la verificación del pago. Operaciones recibirá el pedido listo para preparar."
        />
      </>
    );
  const shippingIndex = state.step < 7 ? 0 : state.step === 7 ? 1 : state.step === 8 ? 2 : 3;
  const ready =
    state.order.lines.every((p) => state.packed.includes(p.id)) && state.carrier.trim() && state.tracking.trim();
  return (
    <>
      <PageTitle
        label="OPERACIONES"
        title="Acompaña el pedido hasta la entrega"
        description={`${state.order.code} · ${state.profile.store} · ${state.profile.city}`}
      >
        <Tag>Propuesta</Tag>
      </PageTitle>
      <div className="delivery-track">
        {[
          ['Pago verificado', CheckCircle2],
          ['En preparación', ClipboardList],
          ['En camino', Truck],
          ['Entrega confirmada', PackageCheck],
        ].map(([label, Icon], i) => (
          <div className={shippingIndex >= i ? 'complete' : ''} key={label}>
            <span>
              <Icon size={25} strokeWidth={1.4} />
            </span>
            <strong>{label}</strong>
            <small>{shippingIndex > i ? 'Completado' : shippingIndex === i ? 'Estado actual' : 'Siguiente'}</small>
          </div>
        ))}
      </div>
      <div className="logistics-layout">
        <section className="panel packing">
          <div className="panel-heading">
            <div>
              <h2>Prepara las referencias</h2>
              <p>Marca cada referencia después de verificar talla y cantidad.</p>
            </div>
            <Tag tone="neutral">{state.order.units} prendas</Tag>
          </div>
          {state.order.lines.map((line) => (
            <label className="packing-line" key={line.id}>
              <input
                type="checkbox"
                disabled={state.step !== 7}
                checked={state.packed.includes(line.id)}
                onChange={() => dispatch({ type: 'PACK', id: line.id })}
              />
              <div>
                <strong>{line.name}</strong>
                <span>
                  {line.id} · {line.units} unidades
                </span>
                <small>
                  {line.entries
                    .filter(([, q]) => q)
                    .map(([key, q]) => `${key.split('|')[1]} T${key.split('|')[2]}: ${q}`)
                    .join(' · ')}
                </small>
              </div>
              <PackageCheck size={22} />
            </label>
          ))}
          <div className="shipping-fields">
            <label>
              <span>Transportadora</span>
              <input
                value={state.carrier}
                readOnly={state.step !== 7}
                onChange={(e) =>
                  dispatch({
                    type: 'SHIPPING_FIELD',
                    key: 'carrier',
                    value: e.target.value,
                  })
                }
              />
            </label>
            <label>
              <span>Número de guía</span>
              <input
                value={state.tracking}
                readOnly={state.step !== 7}
                onChange={(e) =>
                  dispatch({
                    type: 'SHIPPING_FIELD',
                    key: 'tracking',
                    value: e.target.value,
                  })
                }
              />
            </label>
          </div>
          <p className="fine-print">
            Registra los datos de despacho manualmente en este escenario. La integración con transportadoras requiere
            definición de alcance.
          </p>
        </section>
        <aside className="dispatch-card">
          <span className="eyebrow">{state.step >= 9 ? 'ENTREGA CONFIRMADA' : 'CONTROL DE DESPACHO'}</span>
          <h2>
            {state.step === 6
              ? 'Entrega la orden a bodega'
              : state.step === 7
                ? 'Verifica. Empaca. Despacha.'
                : state.step === 8
                  ? 'Registra la llegada'
                  : 'Prepara la siguiente compra'}
          </h2>
          <p>
            {state.step === 6
              ? 'El pedido conserva el detalle que eligió la tienda. Inicia la preparación para habilitar la lista de verificación.'
              : state.step === 7
                ? 'Completa la lista y registra la guía. El sistema añadirá el evento al pedido y simulará el aviso al cliente.'
                : state.step === 8
                  ? `Consulta la guía ${state.tracking}. Confirma la entrega cuando operaciones compruebe la recepción.`
                  : 'El historial ya incluye la entrega. Programa una revisión de recompra según el ciclo de la tienda.'}
          </p>
          {state.step === 6 && (
            <Button onClick={() => act({ type: 'PREPARE' }, 'Pedido en preparación. La venta conserva su estado.')}>
              Iniciar preparación
            </Button>
          )}
          {state.step === 7 && (
            <Button
              disabled={!ready}
              onClick={() => act({ type: 'SHIP' }, 'Despacho registrado. Aviso de WhatsApp simulado.')}
            >
              Registrar despacho
            </Button>
          )}
          {state.step === 8 && (
            <Button onClick={() => act({ type: 'DELIVER' }, 'Entrega confirmada. Revisión de recompra disponible.')}>
              Confirmar entrega
            </Button>
          )}
          {state.step >= 9 && <Button onClick={() => goto('retention')}>Explorar recompra</Button>}
          <div className="dispatch-separation">
            <CheckCircle2 size={17} />
            <p>Conserva la venta exitosa en el CRM. Actualiza el estado operativo en el pedido.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
function Retention({ state, dispatch, act }) {
  const [days, setDays] = useState(30);
  const [preview, setPreview] = useState(false);
  return (
    <>
      <PageTitle
        label="CONTINUIDAD COMERCIAL"
        title="Vuelve a conversar con una razón"
        description="Programa seguimientos que respondan al momento de cada tienda."
      >
        <Tag>Propuesta</Tag>
      </PageTitle>
      <div className="retention-layout">
        <section className="panel automation-panel">
          <div className="panel-heading">
            <h2>Reglas de seguimiento</h2>
            <Bell size={19} />
          </div>
          {[
            ['quote', 'Cotización sin respuesta', 'Tras 48 horas. Recuerda el pedido pendiente al cliente.'],
            ['repeat', 'Revisión de recompra', 'Después de la entrega. Recupera el pedido anterior.'],
            ['collection', 'Nueva colección', 'Selecciona mayoristas por ciudad y comparte las referencias.'],
          ].map(([key, title, text]) => (
            <div className="automation-rule" key={key}>
              <span className={`rule-icon ${state.automation[key] ? 'on' : ''}`}>
                {key === 'quote' ? (
                  <Clock3 size={19} />
                ) : key === 'repeat' ? (
                  <RotateCcw size={19} />
                ) : (
                  <Shirt size={19} />
                )}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <button
                role="switch"
                aria-checked={state.automation[key]}
                aria-label={title}
                className={`switch ${state.automation[key] ? 'on' : ''}`}
                onClick={() => dispatch({ type: 'AUTOMATION', key })}
              >
                <span />
              </button>
            </div>
          ))}
          <div className="contact-permission">
            <label>
              <input type="checkbox" checked={state.consent} onChange={() => dispatch({ type: 'CONSENT' })} />
              <span>La tienda autorizó este contacto en el escenario.</span>
            </label>
            <p className="fine-print">
              Usa una plantilla aprobada por Meta fuera de la ventana de atención. Valida permisos, costos y reglas
              antes de activar la automatización real.
            </p>
          </div>
          <div className="automation-help">
            <span className="eyebrow">PRUEBA EL SEGUIMIENTO</span>
            <p>
              En Pedidos, simula 48 horas sin respuesta después de enviar la cotización. Activa la regla para registrar
              un recordatorio.
            </p>
            <button className="text-button small" onClick={() => goto('orders')}>
              Abrir pedidos <ArrowRight size={15} />
            </button>
          </div>
        </section>
        <section className="repeat-panel">
          <span className="eyebrow">LA SIGUIENTE COMPRA</span>
          <h2>
            Retoma lo que
            <br />
            la tienda <em>ya eligió.</em>
          </h2>
          {state.step < 9 ? (
            <>
              <p>Confirma la entrega del primer pedido para habilitar la recompra con su detalle.</p>
              <Button onClick={() => goto(journey[state.step].view)}>Continuar recorrido</Button>
            </>
          ) : (
            <>
              <div className="last-order">
                <span className="avatar lilac">PP</span>
                <div>
                  <strong>{state.profile.store}</strong>
                  <span>
                    {state.order.units} prendas · {money(state.order.total)}
                  </span>
                </div>
                <CheckCircle2 size={18} />
              </div>
              <label className="days-range">
                <span>
                  Revisa la recompra después de <strong>{days} días</strong>
                </span>
                <input
                  type="range"
                  aria-label="Días para revisar la recompra"
                  min="15"
                  max="90"
                  step="5"
                  value={days}
                  onChange={(e) => {
                    setDays(Number(e.target.value));
                    setPreview(false);
                  }}
                />
                <div>
                  <span>15 días</span>
                  <span>90 días</span>
                </div>
              </label>
              <button
                className="text-button small"
                disabled={!state.automation.repeat || !state.consent}
                onClick={() => setPreview(true)}
              >
                Simular día {days} <ArrowRight size={15} />
              </button>
              {(!state.automation.repeat || !state.consent) && (
                <p className="inline-notice">
                  Activa la regla de recompra y el permiso de contacto para previsualizar el mensaje.
                </p>
              )}
              {preview && state.automation.repeat && state.consent && (
                <div className="repeat-preview">
                  <span>VISTA PREVIA DEL MENSAJE</span>
                  <p>
                    Hola, {state.profile.name}. ¿Quieres reponer las prendas de tu último pedido? Abre el resumen y
                    confirma las cantidades que necesita tu tienda.
                  </p>
                </div>
              )}
              {state.step === 9 ? (
                <Button
                  onClick={() => act({ type: 'REPEAT' }, 'Solicitud CK-D2049 creada. Conserva la venta anterior.')}
                >
                  Repetir pedido
                </Button>
              ) : (
                <div className="repeat-success">
                  <CheckCircle2 size={23} />
                  <strong>Solicitud {state.repeat.code} creada</strong>
                  <p>Valida existencias y precios antes de cotizar de nuevo.</p>
                  <button className="text-button small" onClick={() => goto('reports')}>
                    Ver resultado del ciclo <ArrowRight size={15} />
                  </button>
                </div>
              )}
              <p className="fine-print">
                El cliente puede solicitar repetir desde su historial. La nueva solicitud queda por validar y conserva
                la venta anterior.
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
function Reports({ state, act }) {
  const [period, setPeriod] = useState('Recorrido completo');
  const [metric, setMetric] = useState('commercial');
  function download() {
    const rows = [
      ['pedido', 'tienda', 'ciudad', 'unidades', 'valor_prendas_cop', 'estado'],
      ...(state.order
        ? [
            [
              state.order.code,
              state.profile.store,
              state.profile.city,
              state.order.units,
              state.order.total,
              state.step >= 6 ? 'Pago verificado' : 'En seguimiento',
            ],
          ]
        : []),
      ...(state.repeat
        ? [
            [
              state.repeat.code,
              state.profile.store,
              state.profile.city,
              state.repeat.units,
              state.repeat.total,
              'Solicitud por validar',
            ],
          ]
        : []),
    ];
    const safe = (value) => {
      let v = String(value);
      if (/^[=+@\-\t\r]/.test(v)) v = "'" + v;
      return '"' + v.replaceAll('"', '""') + '"';
    };
    const csv = '\uFEFF' + rows.map((row) => row.map(safe).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CrazyKids-demo-pedidos.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    act({ type: 'NOOP' }, 'Exportación de ejemplo descargada.');
  }
  const milestones =
    metric === 'commercial'
      ? [
          ['Contacto identificado', 1],
          ['Catálogo compartido', 2],
          ['Pedido registrado', 3],
          ['Cotización enviada', 4],
          ['Pedido confirmado', 5],
          ['Pago verificado', 6],
          ['Solicitud de recompra', 10],
        ]
      : [
          ['Pago verificado', 6],
          ['Preparación iniciada', 7],
          ['Despacho registrado', 8],
          ['Entrega confirmada', 9],
        ];
  return (
    <>
      <PageTitle
        label="DIRECCIÓN"
        title="Mide el recorrido que acabas de completar"
        description="Los resultados cambian con tus acciones sobre la tienda de ejemplo."
      >
        <button className="button secondary" onClick={download}>
          <Download size={16} />
          Exportar pedidos
        </button>
      </PageTitle>
      <Stats state={state} />
      <div className="reports-layout">
        <section className="panel report-milestones">
          <div className="panel-heading">
            <h2>Avance de la tienda</h2>
            <Tag tone="neutral">1 tienda</Tag>
          </div>
          <div className="inner-tabs">
            <button className={metric === 'commercial' ? 'active' : ''} onClick={() => setMetric('commercial')}>
              Comercial
            </button>
            <button className={metric === 'logistics' ? 'active' : ''} onClick={() => setMetric('logistics')}>
              Operaciones
            </button>
          </div>
          {milestones.map(([title, step]) => (
            <div className="milestone-bar" key={title}>
              <span>{title}</span>
              <div>
                <span style={{ width: state.step >= step ? '100%' : '0%' }} />
              </div>
              <strong>{state.step >= step ? '1' : '0'}</strong>
            </div>
          ))}
          <p className="fine-print">
            Cada fila cuenta si la tienda alcanzó el hito. Una solicitud de recompra expresa intención. Confirma el
            segundo pago para medir una segunda venta.
          </p>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>Bitácora de actividad</h2>
            <select aria-label="Filtrar actividad" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option>Recorrido completo</option>
              <option>Últimos 3 movimientos</option>
            </select>
          </div>
          <History state={state} limit={period === 'Recorrido completo' ? undefined : 3} />
        </section>
      </div>
      <div className="report-direction">
        <span className="eyebrow">AMPLÍA LA MEDICIÓN EN LA IMPLEMENTACIÓN</span>
        <div>
          <p>
            <strong>Define metas por asesor.</strong> Relaciona ventas confirmadas con el objetivo mensual.
          </p>
          <p>
            <strong>Calibra el pronóstico.</strong> Usa probabilidades por etapa sustentadas en cierres históricos.
          </p>
          <p>
            <strong>Verifica la recompra.</strong> Cuenta clientes con dos pedidos pagados en el periodo.
          </p>
        </div>
      </div>
    </>
  );
}

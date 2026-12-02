import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  ArrowRight,
  ClipboardList,
  Package,
  Warehouse,
  Scissors,
  FilePlus2,
  List,
  ArrowLeft,
  CheckCircle2,
  Users,
  Truck,
  BarChart3,
  Play,
  Volume2,
  VolumeX,
  MapPin,
  Tag as TagIcon,
  Boxes,
  FileUp,
} from 'lucide-react';
import { useStore } from './store.js';
import { normalizeOperations, roles, orderUnits, packedUnits } from './operationsModel.js';
import SalesWorkspace from './OperationsSales.jsx';
import AdminWorkspace from './OperationsAdmin.jsx';
import Production from './Production.jsx';
import WarehouseWorkspace from './OperationsWarehouse.jsx';
import OperationsTour from './OperationsTour.jsx';
import ColorInventory from './ColorInventory.jsx';
import ProcessMap from './ProcessMap.jsx';
import AdminOverview from './AdminOverview.jsx';
import Retail from './Retail.jsx';
import Login from './Login.jsx';
import LiveSales from './LiveSales.jsx';
import SalesIndicators from './SalesIndicators.jsx';
import { userById } from './users.js';
import './operations.css';
import './taller.css';
import BrandMark, { BrandStage } from './ui/BrandMark.jsx';
import * as I from './ui/icons.jsx';

// Cada área tiene su hilo (color) y su menú con iconos propios del oficio.
const menus = {
  storeadmin: [
    ['restock', 'Surtidos por aprobar', I.IconoSurtido],
    ['stock', 'Inventario de locales', I.IconoInventario],
  ],
  sales: [
    ['orders', 'Mis pedidos', I.IconoOrden],
    ['new', 'Nuevo pedido', I.IconoOrdenNueva],
    ['import', 'Pedido del cliente', I.IconoSubir],
    ['review', 'Revisión y envío', I.IconoRevision],
    ['clients', 'Clientes', I.IconoClientes],
    ['articles', 'Artículos y precios', I.IconoPrecio],
    ['indicators', 'Indicadores', I.IconoIndicadores],
    ['restock', 'Surtidos por aprobar', I.IconoSurtido],
  ],
  admin: [
    ['cuts', 'Control de cortes', I.IconoCorte],
    ['stations', 'Estaciones', I.IconoEstaciones],
    ['finishing', 'Terminación', I.IconoAguja],
    ['satellites', 'Satélites', I.IconoCarrete],
    ['maquila', 'Maquila externa', I.IconoMaquila],
    ['supplies', 'Insumos', I.IconoMedida],
  ],
  store: [
    ['pos', 'Nueva remisión', I.IconoRemision],
    ['remissions', 'Remisiones', I.IconoOrden],
    ['clients', 'Clientes', I.IconoClientes],
    ['articles', 'Precios de venta', I.IconoPrecio],
    ['stock', 'Inventario de locales', I.IconoInventario],
    ['restock', 'Surtido desde Bodega', I.IconoSurtido],
  ],
  direction: [
    ['summary', 'Resumen general', I.IconoResumen],
    ['costs', 'Costos', I.IconoCostos],
    ['indicators', 'Indicadores de ventas', I.IconoIndicadores],
    ['articles', 'Artículos y precios', I.IconoPrecio],
    ['stock', 'Inventarios', I.IconoInventario],
    ['accounts', 'Cuentas y remisiones', I.IconoRemision],
    ['permissions', 'Permisos', I.IconoPermisos],
  ],
  warehouse: [
    ['tasks', 'Por empacar', I.IconoLona],
    ['completed', 'Despachados', I.IconoLonaLista],
    ['receipts', 'Cortes terminados', I.IconoRecibir],
    ['imperfects', 'Imperfectos / corrección', I.IconoImperfecto],
    ['inventory', 'Inventario por color', I.IconoTalla],
    ['restock', 'Surtido de locales', I.IconoSurtido],
  ],
};
export default function Operations({ persisted = true }) {
  const { pathname } = useLocation(),
    navigate = useNavigate();
  const sound = useStore((s) => s.sound),
    toggleSound = useStore((s) => s.toggleSound);
  const demo = useStore((s) => s.demo),
    dispatch = useStore((s) => s.dispatch),
    role = useStore((s) => s.opsRole),
    setRole = useStore((s) => s.setOpsRole),
    setUser = useStore((s) => s.setOpsUser),
    user = userById(useStore((s) => s.opsUser));
  const ops = normalizeOperations(demo.operations),
    [notice, setNotice] = useState('');
  const [, , , area, section, id] = pathname.split('/');
  const go = (part = '') => navigate(`/demo/operations/${role}${part ? '/' + part : ''}`);
  const exit = () => {
    setRole(null);
    navigate('/demo/operations');
  };
  useEffect(() => {
    if (demo.operations?.colorVersion !== 1) dispatch({ type: 'OPS_EXAMPLES' });
  }, [demo.operations?.colorVersion, dispatch]);
  useEffect(() => {
    setNotice('');
  }, [pathname]);
  // Enlaces directos desde el mapa o el whiteboard: sin perfil activo, entra al área del enlace.
  useEffect(() => {
    if (area && roles[area] && !roles[role]) setRole(area);
  }, [area, role, setRole]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  const send = (kind, extra = {}, message = '') => {
    const before = useStore.getState().demo.operations;
    dispatch({ type: 'OPS', kind, ...extra });
    const changed = useStore.getState().demo.operations !== before;
    if (message) setNotice(changed ? message : 'No se pudo completar. Revisa los datos y el estado del pedido.');
    return changed;
  };
  if (area === 'mapa') return <ProcessMap />;
  if (area === 'envivo') return <LiveSales />;
  if (area && roles[area] && !roles[role]) return null;
  if (!area)
    return (
      <div className="work-access">
        <BrandMark size={900} className="work-watermark" tone="mono" />
        <header>
          <span className="work-brand">
            <BrandMark size={34} />
            <strong>COLOSO</strong>
          </span>
          <span>Software interno de Crazy Kids</span>
          <a href="#/demo/operations/mapa">Mapa del proceso</a>
          <a href="#/demo/inbox" onClick={() => setRole(null)}>
            Espacio comercial · WhatsApp y catálogo
          </a>
        </header>
        <main id="main" tabIndex={-1}>
          <section className="access-hero">
            <BrandStage size={260} />
            <div>
              <p className="access-kicker">Del corte al despacho</p>
              <h1>Entrar a COLOSO</h1>
              <p>
                COLOSO es el software interno de Crazy Kids. Elige un usuario y escribe la clave para ver exactamente lo
                que esa persona ve y puede registrar.
              </p>
            </div>
          </section>
          <a className="live-entry" href="#/demo/operations/envivo">
            <Play size={18} />
            <span>
              <strong>Demo en vivo · Ventas</strong>
              <small>Un pedido de principio a fin, paso a paso, con el usuario de cada área.</small>
            </span>
          </a>
          <p>
            <a className="wk-btn primary" href="#/demo/operations/mapa">
              Ver mapa del proceso <ArrowRight size={16} />
            </a>
          </p>
          <OperationsTour />
          <Login
            onEnter={(u) => {
              setUser(u.id);
              navigate(`/demo/operations/${u.role}`);
            }}
          />
          <div className="work-explainer">
            <strong>Seis áreas, once usuarios, una misma información</strong>
            <p>
              Ventas registra y libera órdenes. Los locales venden con remisión y piden surtido, que aprueba la
              administración de locales. Producción entrega prendas terminadas. Bodega recibe y despacha. Administración
              consulta costos, inventarios y cuentas de todas.
            </p>
            <small>
              Accesos simulados para presentar el flujo. Los datos se guardan en este navegador. Los enlaces del mapa
              entran con el primer usuario de cada área.
            </small>
          </div>
        </main>
      </div>
    );
  if (!roles[role] || !user || area !== role)
    return (
      <div className="work-access">
        <main id="main" tabIndex={-1}>
          <h1>Esta área corresponde a otro perfil</h1>
          <p>
            {roles[role]
              ? `Tu sesión de ${roles[role].label} conserva su propia área de trabajo.`
              : 'Selecciona un perfil de demostración para entrar.'}
          </p>
          <button className="wk-btn primary" onClick={() => (roles[role] ? go() : navigate('/demo/operations'))}>
            {roles[role] ? 'Volver a mi área' : 'Elegir perfil'}
          </button>
        </main>
      </div>
    );
  const r = roles[role],
    current = (section === 'sheet' ? 'tasks' : section) || menus[role][0][0];
  // Administración abre un corte en modo consulta: las acciones no cambian nada porque su perfil no registra movimientos.
  const shared = { ops, send, go, section: section || current, id, notify: setNotice, persisted };
  return (
    <div className={`work-app work-${role}`}>
      <BrandMark size={900} className="work-watermark" tone="mono" />
      <header className="work-header">
        <span className="work-brand">
          <BrandMark key={pathname} size={30} />
          <strong>COLOSO</strong>
        </span>
        <span className="work-area">{r.label}</span>
        <div className="work-person">
          <span className="work-avatar">{user.name.replace('Crazy Kids · ', '').slice(0, 2).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <small>{user.title}</small>
          </div>
        </div>
        <button
          className="wk-btn quiet work-sound"
          data-sound="off"
          aria-label={sound ? 'Silenciar sonidos' : 'Activar sonidos'}
          aria-pressed={sound}
          onClick={toggleSound}
        >
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <a className="wk-btn quiet" href="#/demo/operations/mapa" onClick={() => setRole(null)}>
          Mapa
        </a>
        <button className="wk-btn quiet" aria-label="Cerrar sesión" onClick={exit}>
          <LogOut size={17} />
          <span>Cerrar sesión</span>
        </button>
      </header>
      <div className="work-body">
        <aside className="work-nav">
          <nav aria-label={`Navegación de ${r.label}`}>
            {menus[role].map(([key, label, Icon]) => (
              <button key={key} aria-current={key === current ? 'page' : undefined} onClick={() => go(key)}>
                <Icon size={20} />
                <span>{label}</span>
                {key === 'tasks' && (
                  <b>{ops.orders.filter((o) => ['En empaque', 'Incompleto'].includes(o.status)).length}</b>
                )}
                {key === 'restock' &&
                  role !== 'store' &&
                  ((n) => n > 0 && <b>{n}</b>)(
                    ops.retail.restocks.filter((x) => x.status === (role === 'warehouse' ? 'Pedido' : 'Por aprobar'))
                      .length,
                  )}
                {role === 'admin' && key === 'orders' && (
                  <b>{ops.orders.filter((o) => o.status === 'En revisión').length}</b>
                )}
              </button>
            ))}
          </nav>
          <footer>
            <span className="work-online" />
            Demo local<small>Sesión de {user.name}</small>
          </footer>
        </aside>
        <main id="main" tabIndex={-1} className="work-main">
          <div className="work-breadcrumb">
            <span>{r.label}</span>
            <ArrowRight size={13} />
            <strong>{menus[role].find((m) => m[0] === current)?.[1] || r.label}</strong>
            <small>Guardado en este navegador</small>
          </div>
          <OperationsTour />
          {!persisted && (
            <p className="wk-error" role="alert">
              El navegador no pudo guardar los cambios. Mantén esta pestaña abierta para conservar el trabajo de la
              sesión.
            </p>
          )}
          {role === 'sales' ? (
            current === 'review' ? (
              <AdminWorkspace {...shared} section="orders" go={(part) => go(part.replace(/^orders/, 'review'))} />
            ) : current === 'indicators' ? (
              <SalesIndicators ops={ops} />
            ) : ['articles', 'clients', 'restock'].includes(current) ? (
              <Retail {...shared} section={current} user={user} />
            ) : (
              <SalesWorkspace {...shared} />
            )
          ) : role === 'admin' ? (
            <Production {...shared} />
          ) : ['store', 'storeadmin'].includes(role) ? (
            <Retail {...shared} section={current} user={user} />
          ) : role === 'direction' ? (
            current === 'cut' && id ? (
              <div className="adm-readonly">
                <p className="wk-caption">
                  Consulta de Administración: el corte se ve completo, sin registrar movimientos.
                </p>
                <Production
                  {...shared}
                  section="cuts"
                  go={(part) => (part === 'cuts' ? go('costs') : go(part.replace(/^cuts\//, 'cut/')))}
                />
              </div>
            ) : current === 'indicators' ? (
              <SalesIndicators ops={ops} />
            ) : current === 'articles' ? (
              <Retail {...shared} section="articles" user={user} />
            ) : (
              <AdminOverview {...shared} section={current} />
            )
          ) : current === 'restock' ? (
            <Retail {...shared} section="restock" user={user} />
          ) : current === 'inventory' ? (
            <ColorInventory {...shared} />
          ) : (
            <WarehouseWorkspace {...shared} />
          )}
        </main>
      </div>
      {notice && (
        <div className="work-toast" role="status">
          <CheckCircle2 size={20} />
          {notice}
        </div>
      )}
    </div>
  );
}

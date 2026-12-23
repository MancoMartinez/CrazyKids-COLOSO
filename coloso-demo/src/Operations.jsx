import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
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
import { ProductionIndicators } from './AdminStats.jsx';
import MarthaPanel from './MarthaPanel.jsx';
import Retail from './Retail.jsx';
import Login from './Login.jsx';
import LiveSales from './LiveSales.jsx';
import SalesIndicators from './SalesIndicators.jsx';
import { userById } from './users.js';
import { conServidor } from './servidor/modo.js';
import Conexion, { SinConexion, useAvisoServidor } from './servidor/Conexion.jsx';
import MiCuenta from './servidor/MiCuenta.jsx';
import './servidor/servidor.css';
import { salir } from './servidor/sesion.js';
import './operations.css';
import './taller.css';
import './marca.css';
import CrazyLogo from './ui/CrazyLogo.jsx';
import SimboloEntrada from './ui/SimboloEntrada.jsx';
import MesaTaller from './ui/MesaTaller.jsx';
import TallerLoader from './ui/TallerLoader.jsx';
import TallerBackdrop from './ui/TallerBackdrop.jsx';
import AreaArt from './ui/AreaArt.jsx';
import TiltDepth from './ui/TiltDepth.jsx';
import { SupplyPlanEditor, SupplyCuts } from './SupplyPlan.jsx';
import DesignBoard from './DesignBoard.jsx';
import * as I from './ui/icons.jsx';
import RubberStamp from './ui/RubberStamp.jsx';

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
    ['design', 'Diseño y catálogo', I.IconoDiseno],
  ],
  design: [['catalog', 'Avisos del catálogo', I.IconoDiseno]],
  admin: [
    ['cuts', 'Control de cortes', I.IconoCorte],
    ['program', 'Programación', I.IconoMolde],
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
    ['panel', 'Panel de Martha', I.IconoIndicadores],
    ['summary', 'Resumen general', I.IconoResumen],
    ['costs', 'Costos', I.IconoCostos],
    ['maquila-costs', 'Costos de maquila', I.IconoMaquila],
    ['indicators', 'Indicadores', I.IconoIndicadores],
    ['articles', 'Artículos y precios', I.IconoPrecio],
    ['stock', 'Inventarios', I.IconoInventario],
    ['accounts', 'Cuentas y remisiones', I.IconoRemision],
    ['satellites', 'Satélites y pagos', I.IconoCarrete],
    ['supplies', 'Insumos por corte', I.IconoMedida],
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
  useAvisoServidor(setNotice);
  const exit = () => {
    if (conServidor) {
      salir();
      return;
    }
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
  // El mapa, el recorrido en vivo y la elección de perfil son de la demo: con servidor cada persona entra a su área.
  if (conServidor && !roles[area]) return <Navigate to={`/demo/operations/${role}`} replace />;
  if (area === 'mapa') return <ProcessMap />;
  if (area === 'envivo') return <LiveSales />;
  if (area && roles[area] && !roles[role]) return null;
  if (!area)
    return (
      <div className="work-access">
        <TallerLoader />
        <TallerBackdrop area="access" />
        <header>
          <span className="work-brand">
            <CrazyLogo variant="symbol" tone="gradient" height={34} title="Crazy Kids" />
            <strong>COLOSO</strong>
          </span>
          <span>Crazy Kids</span>
          <a href="#/demo/operations/mapa">Mapa del proceso</a>
          <a href="#/demo/inbox" onClick={() => setRole(null)}>
            Espacio comercial
          </a>
        </header>
        <main id="main" tabIndex={-1}>
          <section className="access-hero">
            <div className="access-art" aria-hidden="true">
              <span className="access-bloque ab1" />
              <span className="access-bloque ab2" />
              <span className="access-bloque ab3" />
              <span className="access-bloque ab4" />
              <SimboloEntrada />
            </div>
            <div>
              <CrazyLogo variant="horizontal" tone="blue" height={64} className="access-logo" />
              <p className="access-kicker">COLOSO · Crazy Kids</p>
              <h1>Iniciar sesión</h1>
              <p>Ingresa con tu usuario y contraseña.</p>
              <Login
                onEnter={(u) => {
                  setUser(u.id);
                  navigate(`/demo/operations/${u.role}`);
                }}
              />
            </div>
          </section>
          <MesaTaller />
          <footer className="access-foot">
            <span>COLOSO · Mancomen para Crazy Kids</span>
            <a href="#/demo/operations/envivo">
              <Play size={14} /> Recorrido de Ventas
            </a>
            <OperationsTour compact />
          </footer>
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
  const shared = {
    ops,
    send,
    go,
    section: section || current,
    id,
    notify: setNotice,
    persisted,
  };
  return (
    <div className={`work-app work-${role}`}>
      <TallerBackdrop area={role} />
      <TiltDepth />
      <RubberStamp orders={ops.orders} />
      <header className="work-header">
        <span className="work-brand">
          <CrazyLogo key={pathname} variant="symbol" tone="gradient" height={30} title="Crazy Kids" />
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
        {conServidor ? (
          <MiCuenta />
        ) : (
          <a className="wk-btn quiet" href="#/demo/operations/mapa" onClick={() => setRole(null)}>
            Mapa
          </a>
        )}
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
          <AreaArt area={role} />
          <footer>
            {conServidor ? (
              <Conexion />
            ) : (
              <>
                <span className="work-online" />
                Demo · datos en este navegador
              </>
            )}
            <small>Sesión de {user.name}</small>
          </footer>
        </aside>
        <main id="main" tabIndex={-1} className="work-main">
          <div className="work-breadcrumb">
            <span>{r.label}</span>
            <ArrowRight size={13} />
            <strong>{menus[role].find((m) => m[0] === current)?.[1] || r.label}</strong>
            <small>{conServidor ? 'Datos compartidos' : 'Guardado en este navegador'}</small>
          </div>
          {conServidor ? <SinConexion /> : <OperationsTour compact />}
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
            ) : current === 'design' ? (
              <DesignBoard ops={ops} send={send} role="sales" />
            ) : ['articles', 'clients', 'restock'].includes(current) ? (
              <Retail {...shared} section={current} user={user} />
            ) : (
              <SalesWorkspace {...shared} />
            )
          ) : role === 'design' ? (
            <DesignBoard ops={ops} send={send} role="design" />
          ) : role === 'admin' ? (
            <Production {...shared} />
          ) : ['store', 'storeadmin'].includes(role) ? (
            <Retail {...shared} section={current} user={user} />
          ) : role === 'direction' ? (
            current === 'cut' && id ? (
              <>
                {ops.production.cuts.find((c) => c.id === id) && (
                  <SupplyPlanEditor
                    ops={ops}
                    send={send}
                    cut={ops.production.cuts.find((c) => c.id === id)}
                    canEdit={!!user?.caps?.includes('articles')}
                  />
                )}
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
              </>
            ) : current === 'panel' ? (
              <MarthaPanel ops={ops} send={send} user={user} />
            ) : current === 'supplies' ? (
              <SupplyCuts ops={ops} go={go} />
            ) : current === 'satellites' ? (
              <Production
                {...shared}
                section="satellites"
                money
                user={user}
                go={(part) => go(part.replace(/^cuts\//, 'cut/'))}
              />
            ) : current === 'indicators' ? (
              <>
                <SalesIndicators ops={ops} />
                <ProductionIndicators ops={ops} />
              </>
            ) : current === 'articles' ? (
              <Retail {...shared} section="articles" user={user} />
            ) : (
              <AdminOverview {...shared} section={current} user={user} />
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

import { useEffect, useState } from 'react'
import { Routes, Route, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, MotionConfig } from 'framer-motion'
import Marca from './Marca.jsx'
import Ico from './Iconos.jsx'
import Portada from './Portada.jsx'
import Cine from './Cine.jsx'
import Notas from './Notas.jsx'
import Resumen from './modulos/Resumen.jsx'
import Conversaciones from './modulos/Conversaciones.jsx'
import Catalogo from './modulos/Catalogo.jsx'
import Pedidos from './modulos/Pedidos.jsx'
import Despachos from './modulos/Despachos.jsx'
import Recompra from './modulos/Recompra.jsx'
import Resultados from './modulos/Resultados.jsx'
import Equipo from './modulos/Equipo.jsx'
import Integraciones from './modulos/Integraciones.jsx'
import { useCK } from './tienda.js'
import { ESCENAS } from './datos.js'
import './cine.css'

export const MODULOS = [
  ['/app/resumen', 'resumen', 'Resumen'],
  ['/app/conversaciones', 'chat', 'Conversaciones'],
  ['/app/catalogo', 'bolsa', 'Catálogo'],
  ['/app/pedidos', 'pedido', 'Pedidos'],
  ['/app/despachos', 'camion', 'Despachos'],
  ['/app/recompra', 'ciclo', 'Recompra'],
  ['/app/resultados', 'grafico', 'Resultados'],
  ['/app/equipo', 'persona', 'Equipo y catálogo'],
  ['/app/integraciones', 'caja', 'Integraciones'],
]

function Riel() {
  return (
    <nav className="riel" aria-label="Módulos">
      <NavLink to="/" className="logo" aria-label="Portada"><Marca tam={26} /></NavLink>
      {MODULOS.map(([ruta, icono, titulo]) => (
        <NavLink key={ruta} to={ruta} className={({ isActive }) => (isActive ? 'si' : '')} aria-label={titulo}>
          {({ isActive }) => (
            <>
              {isActive && <motion.i layoutId="riel-activo" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
              <Ico n={icono} s={20} />
              <span className="globo">{titulo}</span>
            </>
          )}
        </NavLink>
      ))}
      <i className="separa" />
      <NavLink to="/cine" className={({ isActive }) => (isActive ? 'si' : '')} aria-label="El cine">
        <Ico n="cine" s={20} /><span className="globo">El cine</span>
      </NavLink>
      <div className="abajo">
        <NavLink to="/notas" className={({ isActive }) => (isActive ? 'si' : '')} aria-label="Las notas">
          <Ico n="aviso" s={19} /><span className="globo">Las notas</span>
        </NavLink>
      </div>
    </nav>
  )
}

function Buscador({ abierto, cerrar }) {
  const ir = useNavigate()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const todo = [
    ...MODULOS.map(([ruta, , titulo]) => ({ ruta, titulo, pie: 'Módulo' })),
    { ruta: '/cine', titulo: 'El cine', pie: 'Pieza' },
    { ruta: '/notas', titulo: 'Las notas', pie: 'Fuentes' },
    { ruta: '/', titulo: 'Portada', pie: 'Inicio' },
    ...ESCENAS.map((e, i) => ({ ruta: '/cine', estado: { escena: i }, titulo: e.titulo, pie: `Escena ${e.n}` })),
  ]
  const lista = todo.filter((d) => `${d.titulo} ${d.pie}`.toLowerCase().includes(q.toLowerCase().trim()))
  useEffect(() => { setSel(0) }, [q])
  useEffect(() => { if (abierto) setQ('') }, [abierto])
  if (!abierto) return null
  const elegir = (d) => { if (d) { cerrar(); ir(d.ruta, { state: d.estado }) } }
  return (
    <>
      <div className="velo" onClick={cerrar} />
      <div className="buscador" role="dialog" aria-label="Ir a"
        onKeyDown={(e) => {
          if (e.key === 'Escape') cerrar()
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(i + 1, lista.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(0, i - 1)) }
          if (e.key === 'Enter') { e.preventDefault(); elegir(lista[sel]) }
        }}>
        <div className="arriba">
          <Ico n="buscar" s={19} />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ir a un módulo o una escena" aria-label="Ir a" />
          <button className="icono" onClick={cerrar} aria-label="Cerrar"><Ico n="cerrar" s={17} /></button>
        </div>
        <ul>
          {lista.map((d, i) => (
            <li key={d.pie + d.titulo} data-sel={i === sel ? 'si' : 'no'}
              onMouseEnter={() => setSel(i)} onClick={() => elegir(d)}>
              {d.titulo}<span className="pie">{d.pie}</span>
            </li>
          ))}
          {!lista.length && <li className="menor">Nada coincide.</li>}
        </ul>
      </div>
    </>
  )
}

export default function App() {
  const sitio = useLocation()
  const ir = useNavigate()
  const tema = useCK((s) => s.tema)
  const alternarTema = useCK((s) => s.alternarTema)
  const reiniciar = useCK((s) => s.reiniciar)
  const [buscar, setBuscar] = useState(false)

  const portada = sitio.pathname === '/'
  const cine = sitio.pathname === '/cine'
  const modulo = MODULOS.find(([r]) => r === sitio.pathname)

  useEffect(() => { document.documentElement.dataset.tema = tema }, [tema])
  useEffect(() => { window.scrollTo(0, 0) }, [sitio.pathname])

  useEffect(() => {
    const tecla = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBuscar((v) => !v); return }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (e.key.toLowerCase() === 't') alternarTema()
      if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen().catch(() => {})
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alternarTema])

  return (
    <MotionConfig reducedMotion="user">
      {!portada && <Riel />}
      {!portada && !cine && (
        <header className="barra">
          <span className="donde">{modulo ? modulo[2] : sitio.pathname === '/notas' ? 'Las notas' : ''}</span>
          <span className="miga">/</span>
          <span className="menor">Espacio comercial</span>
          <div className="derecha">
            <span className="sello"><b />Datos de ejemplo</span>
            <button className="icono" onClick={() => setBuscar(true)} aria-label="Buscar"><Ico n="buscar" s={18} /></button>
            <button className="icono" onClick={alternarTema} aria-label="Cambiar tema"><Ico n={tema === 'oscuro' ? 'sol' : 'luna'} s={18} /></button>
            <button className="boton fantasma chico" onClick={() => { reiniciar(); ir('/app/conversaciones') }}>
              <Ico n="reiniciar" s={15} />Reiniciar
            </button>
          </div>
        </header>
      )}

      {/* Sin AnimatePresence en las rutas. Con `mode="wait"` el módulo
          nuevo espera a que termine la salida del anterior, y la salida
          del cine arrastra el desmontaje de un canvas con postprocesado.
          Cada vista trae su propia entrada. */}
      <div key={sitio.pathname} className="ruta">
          <Routes location={sitio}>
            <Route path="/" element={<Portada />} />
            <Route path="/cine" element={<Cine />} />
            <Route path="/notas" element={<Notas />} />
            <Route path="/app/resumen" element={<Resumen />} />
            <Route path="/app/conversaciones" element={<Conversaciones />} />
            <Route path="/app/catalogo" element={<Catalogo />} />
            <Route path="/app/pedidos" element={<Pedidos />} />
            <Route path="/app/despachos" element={<Despachos />} />
            <Route path="/app/recompra" element={<Recompra />} />
            <Route path="/app/resultados" element={<Resultados />} />
            <Route path="/app/equipo" element={<Equipo />} />
            <Route path="/app/integraciones" element={<Integraciones />} />
          </Routes>
      </div>

      <Buscador abierto={buscar} cerrar={() => setBuscar(false)} />
    </MotionConfig>
  )
}

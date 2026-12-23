import { useEffect, useRef, useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Field from './field/Field.jsx'
import { prepararPalabra } from './field/formations.js'
import { ESCENAS } from './slides/escenas.jsx'
import { useDeck } from './store.js'
import { EASE } from './ui/kit.jsx'

const TOTAL = ESCENAS.length
const PRESENTADOR = new URLSearchParams(location.search).has('presentador')
const canal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('coloso-venta') : null
let remoto = false
// Sincroniza la ventana del guion y la de proyección (BroadcastChannel y, si hay, la ventana que la abrió).
function enviar(msg) {
  canal?.postMessage(msg)
  try { (window.opener || window.__guion)?.postMessage({ coloso: msg }, '*') } catch (e) {}
}
const SECCIONES = [...new Set(ESCENAS.map((e) => e.sec))]

function Presentador({ i, paso, adelante, atras }) {
  const esc = ESCENAS[i]
  const sig = ESCENAS[i + 1]
  const [t0] = useState(() => Date.now())
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(id) }, [])
  const s = Math.floor((Date.now() - t0) / 1000)
  return (
    <div className="presentador">
      <div className="pr-cab">
        <span className="marca">COLOSO · Guion</span>
        <span>{esc.sec}</span>
        <span className="pr-reloj">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>
      </div>
      <div className="pr-actual"><b>{String(i + 1).padStart(2, '0')}/{TOTAL}</b> {esc.t}{(esc.pasos || 1) > 1 && <i> · paso {paso + 1} de {esc.pasos}</i>}</div>
      <pre className="pr-notas">{esc.notas}</pre>
      <div className="pr-pie">
        <button onClick={atras}>← Volver</button>
        <span>{sig ? <>Sigue: <b>{sig.t}</b></> : 'Última diapositiva'}</span>
        <button onClick={adelante}>Avanzar →</button>
      </div>
    </div>
  )
}

export default function App() {
  const { i, paso, notas, ir, setPaso, toggleNotas } = useDeck()
  const [listo, setListo] = useState(false)
  const [ayuda, setAyuda] = useState(true)
  const extraRef = useRef(null)
  const esc = ESCENAS[i]
  const pasos = esc.pasos || 1
  extraRef.current = esc.extra ? esc.extra(paso) : null

  // La palabra COLOSO se dibuja con la tipografía ya cargada.
  useEffect(() => {
    let vivo = true
    const go = () => { if (vivo) { prepararPalabra('COLOSO'); setListo(true) } }
    document.fonts.load("800 250px 'Archivo Variable'").then(go, go)
    const t = setTimeout(go, 1500)
    return () => { vivo = false; clearTimeout(t) }
  }, [])

  useEffect(() => { history.replaceState(null, '', location.pathname + location.search + `#${i + 1}`) }, [i])

  useEffect(() => {
    if (remoto) { remoto = false; return }
    enviar({ i, paso })
  }, [i, paso])
  useEffect(() => {
    const recibir = (m) => {
      if (!m || typeof m.i !== 'number') return
      const s = useDeck.getState()
      if (m.i === s.i && m.paso === s.paso) return
      remoto = true
      useDeck.setState({ i: Math.max(0, Math.min(TOTAL - 1, m.i)), paso: m.paso || 0 })
    }
    const fc = (e) => recibir(e.data)
    const fw = (e) => recibir(e.data?.coloso)
    canal?.addEventListener('message', fc)
    window.addEventListener('message', fw)
    return () => { canal?.removeEventListener('message', fc); window.removeEventListener('message', fw) }
  }, [])

  const adelante = useCallback(() => {
    const s = useDeck.getState()
    const p = ESCENAS[s.i].pasos || 1
    if (s.paso < p - 1) setPaso(s.paso + 1)
    else ir(s.i + 1, TOTAL)
  }, [])
  const atras = useCallback(() => {
    const s = useDeck.getState()
    if (s.paso > 0) setPaso(s.paso - 1)
    else ir(s.i - 1, TOTAL)
  }, [])

  useEffect(() => {
    const f = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key
      if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); adelante() }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); atras() }
      else if (k === 'Home') ir(0, TOTAL)
      else if (k === 'End') ir(TOTAL - 1, TOTAL)
      else if (k === 'n' || k === 'N') toggleNotas()
      else if ((k === 'p' || k === 'P') && !PRESENTADOR) {
        const u = new URL(location.href); u.searchParams.set('presentador', '')
        window.__guion = window.open(u.toString(), 'coloso-guion', 'width=980,height=760')
      }
      else if (k === 'f' || k === 'F') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.().catch(() => {})
      }
      setAyuda(false)
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])

  if (PRESENTADOR) return <Presentador i={i} paso={paso} adelante={adelante} atras={atras} />

  const Comp = esc.C
  const secActual = SECCIONES.indexOf(esc.sec)

  return (
    <div className={`deck ${notas ? 'con-notas' : ''}`}>
      <Field formacion={listo ? esc.f : 'calma'} extraRef={extraRef} />
      <div className="grano" />

      <header className="cabecera">
        <span className="marca">COLOSO</span>
        <span className="cab-sec">
          {SECCIONES.map((s, k) => (
            <span key={s} className={k === secActual ? 'on' : k < secActual ? 'pasada' : ''}>{s}</span>
          ))}
        </span>
        <span className="cab-num">{String(i + 1).padStart(2, '0')}<i>/{TOTAL}</i></span>
      </header>

      <main className="escenario" onClick={(e) => { if (!e.target.closest('button,a')) adelante() }}>
        <AnimatePresence mode="wait">
          <motion.div key={esc.id} className="capa"
            initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.45, delay: 0.15 } }}>
            <Comp paso={paso} />
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="progreso" aria-label="Avance">
        {ESCENAS.map((e, k) => (
          <button key={e.id} className={`seg ${k === i ? 'on' : ''} ${k < i ? 'hecho' : ''}`} onClick={() => ir(k, TOTAL)} aria-label={`Ir a la ${k + 1}`}>
            {k === i && <motion.span layoutId="seg-luz" className="seg-luz" transition={{ duration: 0.6, ease: EASE }} />}
          </button>
        ))}
      </nav>
      {pasos > 1 && (
        <div className="pasos">{Array.from({ length: pasos }, (_, k) => <span key={k} className={k <= paso ? 'on' : ''} />)}</div>
      )}

      <AnimatePresence>
        {ayuda && i === 0 && (
          <motion.div className="ayuda" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 3 } }} exit={{ opacity: 0 }}>
            <kbd>→</kbd> avanzar <kbd>←</kbd> volver <kbd>F</kbd> pantalla completa <kbd>N</kbd> guion <kbd>P</kbd> guion en otra ventana
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notas && (
          <motion.aside className="notas" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.5, ease: EASE }}>
            <div className="notas-cab"><span>Guion · {String(i + 1).padStart(2, '0')}</span><button onClick={toggleNotas}>Cerrar (N)</button></div>
            <pre>{esc.notas}</pre>
            {i < TOTAL - 1 && <div className="notas-sig">Sigue: {ESCENAS[i + 1].sec} · {String(i + 2).padStart(2, '0')}</div>}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  )
}

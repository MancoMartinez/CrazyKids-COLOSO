import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Escena from './Escena.jsx'
import Ico from './Iconos.jsx'
import { ESCENAS, SEG_POR_ESCENA, DURACION } from './datos.js'
import { reloj, plata, numero, tope } from './util.jsx'

const VELOCIDADES = [0.5, 1, 1.5, 2]
const SALIDA = [0.16, 1, 0.3, 1]

/* La cifra vuelve a contar en cada escena. La clave del elemento la
   desmonta y la monta, así el conteo arranca de cero sin un efecto que
   vigile el índice. */
function Cifra({ dato }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (dato.texto) return
    let f
    const t0 = performance.now()
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / 950)
      setV(Math.round(dato.valor * (1 - Math.pow(1 - t, 3))))
      if (t < 1) f = requestAnimationFrame(paso)
    }
    f = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(f)
  }, [dato])
  if (dato.texto) return dato.texto
  return `${dato.moneda ? plata(v) : numero(v)}${dato.sufijo || ''}`
}

export default function Cine() {
  const t = useRef(0)
  const progreso = useRef(0)
  const pulso = useRef(0)
  const camara = useRef(ESCENAS[0].camara)
  const barra = useRef(null)
  const marca = useRef(null)
  const [escena, setEscena] = useState(0)
  const [corriendo, setCorriendo] = useState(false)
  const [velocidad, setVelocidad] = useState(1)
  const [corte, setCorte] = useState(0)
  const sitio = useLocation()

  const aplicar = () => {
    const seg = t.current
    progreso.current = Math.min(9, seg / SEG_POR_ESCENA)
    const u = (seg % SEG_POR_ESCENA) / SEG_POR_ESCENA
    /* La nube se abre en mitad del cambio de forma y se vuelve a cerrar.
       El corte deja de ser un salto y pasa a ser un estallido. */
    pulso.current = 0.3 * Math.sin(tope((u - 0.16) / 0.56, 0, 1) * Math.PI)
    if (barra.current) {
      barra.current.value = String(seg)
      barra.current.style.setProperty('--avance', `${(seg / DURACION) * 100}%`)
    }
    if (marca.current) marca.current.textContent = reloj(seg)
    setEscena((v) => {
      const i = Math.min(ESCENAS.length - 1, Math.floor(seg / SEG_POR_ESCENA))
      return v === i ? v : i
    })
  }

  useEffect(() => {
    const i = sitio.state?.escena
    if (typeof i === 'number') t.current = i * SEG_POR_ESCENA
    aplicar()
  }, [sitio.state])

  useEffect(() => {
    camara.current = ESCENAS[escena].camara
    setCorte((c) => c + 1)
  }, [escena])

  useEffect(() => {
    if (!corriendo) return
    let f
    let previo = performance.now()
    const paso = (ahora) => {
      const dt = (ahora - previo) / 1000
      previo = ahora
      t.current = Math.min(DURACION, t.current + dt * velocidad)
      aplicar()
      if (t.current >= DURACION) { setCorriendo(false); return }
      f = requestAnimationFrame(paso)
    }
    const oculto = () => { if (document.hidden) setCorriendo(false) }
    document.addEventListener('visibilitychange', oculto)
    f = requestAnimationFrame(paso)
    return () => { cancelAnimationFrame(f); document.removeEventListener('visibilitychange', oculto) }
  }, [corriendo, velocidad])

  const irA = (i) => { t.current = tope(i, 0, ESCENAS.length - 1) * SEG_POR_ESCENA; aplicar() }
  const alternar = () => { if (t.current >= DURACION) t.current = 0; setCorriendo((v) => !v) }

  useEffect(() => {
    const tecla = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (e.code === 'Space') { e.preventDefault(); alternar() }
      if (e.key === 'ArrowRight') { e.preventDefault(); irA(escena + 1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); irA(escena - 1) }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [escena, corriendo])

  const e = ESCENAS[escena]
  const palabras = e.titulo.split(' ')

  return (
    <div className="cine">
      <div className="escenario">
      <Escena progreso={progreso} pulso={pulso} camara={camara} alza={0.34} clase="cine-escena" />
      <div className="grano" aria-hidden="true" />

      <AnimatePresence>
        <motion.div key={corte} className="barrido" aria-hidden="true"
          initial={{ x: '-40%', opacity: 0 }}
          animate={{ x: '140%', opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.05, ease: SALIDA }} />
      </AnimatePresence>

      <div className="cine-alto">
        <span className="rot">Crazy Kids · el circuito en 1:10</span>
        <span className="rot"><b ref={marca}>0:00</b> <i>/ {reloj(DURACION)}</i></span>
      </div>

      <div className="cine-pie">
        <div className="cine-texto">
          <span className="rot" key={`n${escena}`}>Escena {e.n} · {e.corto}</span>
          <h1 aria-live="polite">
            {palabras.map((w, i) => (
              <span className="palabra" key={`${escena}-${i}`}>
                <motion.span initial={{ y: '112%' }} animate={{ y: 0 }}
                  transition={{ duration: 0.78, delay: 0.05 * i, ease: SALIDA }}>{w}</motion.span>
              </span>
            ))}
          </h1>
          <motion.i className="regla" key={`r${escena}`}
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
            transition={{ duration: 1, delay: 0.32, ease: SALIDA }} />
          <motion.p key={`p${escena}`}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: SALIDA }}>{e.linea}</motion.p>
        </div>

        <motion.div className="cine-dato" key={`d${escena}`}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.9, ease: SALIDA }}>
          <strong><Cifra dato={e.dato} /></strong>
          <span>{e.dato.rotulo}</span>
        </motion.div>
      </div>

      <motion.div className="cine-aviso" key={`a${escena}`}
        initial={{ opacity: 0, x: 54, filter: 'blur(12px)' }}
        animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.72, delay: 1.25, ease: SALIDA }}>
        <i /><span>{e.chip}</span>
      </motion.div>

      </div>

      <div className="transporte">
        <input ref={barra} className="linea-tiempo" type="range" min="0" max={DURACION} step="0.05"
          defaultValue="0" aria-label="Posición del recorrido"
          onChange={(ev) => { t.current = Number(ev.target.value); aplicar() }} />
        <div className="mandos">
          <button onClick={() => { irA(0); setCorriendo(false) }} aria-label="Volver al inicio"><Ico n="reiniciar" /></button>
          <button onClick={() => irA(escena - 1)} disabled={escena === 0} aria-label="Escena anterior"><Ico n="atras" /></button>
          <button className="grande" onClick={alternar} aria-label={corriendo ? 'Pausar' : 'Reproducir'}>
            <Ico n={corriendo ? 'pausa' : 'play'} s={20} />
          </button>
          <button onClick={() => irA(escena + 1)} disabled={escena === ESCENAS.length - 1} aria-label="Escena siguiente"><Ico n="adelante" /></button>
          <span className="estado rot">{corriendo ? 'Reproduciendo' : t.current >= DURACION ? 'Fin' : 'En pausa'}</span>
          <div className="velocidad" role="group" aria-label="Velocidad">
            {VELOCIDADES.map((v) => (
              <button key={v} className={v === velocidad ? 'si' : ''} onClick={() => setVelocidad(v)}>{v}×</button>
            ))}
          </div>
        </div>
      </div>

      <nav className="capitulos" aria-label="Escenas">
        {ESCENAS.map((s, i) => (
          <button key={s.n} onClick={() => irA(i)} aria-current={i === escena ? 'step' : undefined}
            className={i === escena ? 'hoy' : i < escena ? 'visto' : ''}>
            <b>{s.n}</b><span>{s.corto}</span>
            {i === escena && <motion.i layoutId="capitulo" transition={{ type: 'spring', stiffness: 340, damping: 34 }} />}
          </button>
        ))}
      </nav>
    </div>
  )
}

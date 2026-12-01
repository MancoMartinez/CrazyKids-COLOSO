import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Escena from './Escena.jsx'
import Marca from './Marca.jsx'
import Ico from './Iconos.jsx'
import { useCK } from './tienda.js'

const SALIDA = [0.16, 1, 0.3, 1]
const sube = (i) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay: 0.15 + i * 0.09, ease: SALIDA },
})

export default function Portada() {
  const tema = useCK((s) => s.tema)
  const avance = useRef(0)
  const camara = useRef({ z: 4.2, y: 0, giro: 0 })

  /* El objeto recorre las diez formas del circuito y se detiene en la
     marca. La portada es el tráiler de la pieza completa. */
  useEffect(() => {
    const lento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (lento) { avance.current = 9; return }
    const t0 = performance.now()
    let f
    const correr = (ahora) => {
      const t = Math.min(1, (ahora - t0) / 7000)
      avance.current = 9 * (1 - Math.pow(1 - t, 3))
      camara.current = { z: 4.2 - t * 0.5, y: 0, giro: (1 - t) * 0.3 }
      if (t < 1) f = requestAnimationFrame(correr)
    }
    f = requestAnimationFrame(correr)
    return () => cancelAnimationFrame(f)
  }, [])

  return (
    <div className="portada">
      <Escena progreso={avance} camara={camara} claro={tema === 'claro'} clase="" />

      <nav className="nav">
        <span className="marca-txt"><Marca tam={22} />Crazy Kids</span>
        <span className="rot" style={{ marginLeft: 10 }}>Conectado</span>
        <span className="der">
          <Link to="/cine">El cine</Link>
          <Link to="/app/resumen">El sistema</Link>
          <Link to="/notas">Las notas</Link>
        </span>
      </nav>

      <div className="dentro">
        <motion.p className="rot" {...sube(0)}>Propuesta · septiembre de 2026</motion.p>
        <motion.h1 className="titular" {...sube(1)}>
          Nada se pierde<br />entre el saludo<br />y la venta.
        </motion.h1>
        <motion.p className="bajada" {...sube(2)}>
          El bot atiende de noche. El catálogo cobra el precio de hoy. El tablero guarda
          cada movimiento con su fecha. Ya corre en producción.
        </motion.p>
        <motion.div className="acciones" {...sube(3)}>
          <Link className="boton" to="/cine"><Ico n="play" s={15} />Ver el circuito · 1:10</Link>
          <Link className="boton fantasma" to="/app/conversaciones">Entrar al sistema<Ico n="flecha" s={16} /></Link>
        </motion.div>
        <motion.p className="menor" style={{ color: 'var(--tinta-3)' }} {...sube(4)}>
          Las mismas 14.000 partículas recorren las diez etapas. Ninguna nace y ninguna muere.
        </motion.p>
      </div>
    </div>
  )
}

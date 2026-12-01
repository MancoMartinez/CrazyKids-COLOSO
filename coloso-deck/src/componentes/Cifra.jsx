import { useEffect, useRef } from 'react'
import { motion, useInView, useMotionValue, useSpring } from 'framer-motion'
import { hexEn } from '../data/marca.js'

/* Cifra que cuenta hasta su valor cuando entra en pantalla. Encima
   lleva una barra que crece y toma su color de la altura que le toca
   en el degradado de la marca, así la fila de cifras se lee como un
   corte del logo. El valor se formatea en español de Colombia. */
export default function Cifra({
  valor, sufijo = '', prefijo = '', decimales = 0, texto,
  alto = 1, i = 0, baja = false,
}) {
  const ref = useRef(null)
  const enVista = useInView(ref, { once: true, margin: '-12% 0px' })
  const mv = useMotionValue(0)
  const suave = useSpring(mv, { stiffness: 70, damping: 22, mass: .9 })
  const salida = useRef(null)

  useEffect(() => { if (enVista) mv.set(valor) }, [enVista, valor, mv])

  useEffect(() => suave.on('change', (v) => {
    if (salida.current) {
      salida.current.textContent = v.toLocaleString('es-CO', {
        minimumFractionDigits: decimales, maximumFractionDigits: decimales,
      })
    }
  }), [suave, decimales])

  return (
    <motion.div
      ref={ref} className="cifra"
      initial={{ opacity: 0, y: 16 }}
      animate={enVista ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: .58, delay: i * .07, ease: [.16, 1, .3, 1] }}
    >
      <motion.i
        aria-hidden className="tope"
        style={{ background: hexEn(alto), transformOrigin: 'left' }}
        initial={{ scaleX: 0 }}
        animate={enVista ? { scaleX: 1 } : {}}
        transition={{ duration: .8, delay: i * .07 + .12, ease: [.16, 1, .3, 1] }}
      />
      <span className="n" style={baja ? { color: 'var(--vino)' } : undefined}>
        {prefijo}<span ref={salida}>0</span><span className="u">{sufijo}</span>
      </span>
      <div className="d">{texto}</div>
    </motion.div>
  )
}

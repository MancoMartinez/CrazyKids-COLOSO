import { motion, animate, useMotionValue, useTransform } from 'framer-motion'
import { useEffect, useState, Fragment } from 'react'

export const EASE = [0.16, 1, 0.3, 1]

// Título con revelado palabra por palabra detrás de una máscara.
export function Titulo({ children, as: Tag = 'h1', className = '', delay = 0, stagger = 0.06 }) {
  const palabras = String(children).split(' ')
  return (
    <Tag className={`titulo ${className}`} aria-label={children}>
      {palabras.map((p, i) => (<Fragment key={i}>{i > 0 && ' '}
        <span className="mask" aria-hidden>
          <motion.span
            className="pal"
            initial={{ y: '110%', rotate: 4 }}
            animate={{ y: '0%', rotate: 0 }}
            exit={{ y: '-110%', transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0], delay: i * 0.015 } }}
            transition={{ duration: 0.95, ease: EASE, delay: delay + i * stagger }}
          >{p}</motion.span>
        </span></Fragment>
      ))}
    </Tag>
  )
}

export function Aparece({ children, delay = 0, y = 26, className = '', as = 'div', ...rest }) {
  const M = motion[as]
  return (
    <M className={className}
      initial={{ opacity: 0, y, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -14, filter: 'blur(6px)', transition: { duration: 0.3 } }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      {...rest}
    >{children}</M>
  )
}

export function Kicker({ children, delay = 0, color }) {
  return (
    <Aparece delay={delay} y={10} className="kicker" style={color ? { '--k': color } : undefined}>
      <span className="kicker-linea" />{children}
    </Aparece>
  )
}

export function Contador({ to, from = 0, dur = 1.6, delay = 0, className = '' }) {
  const v = useMotionValue(from)
  const r = useTransform(v, (x) => Math.round(x).toLocaleString('es-CO'))
  useEffect(() => { const c = animate(v, to, { duration: dur, delay, ease: EASE }); return c.stop }, [to])
  return <motion.span className={className}>{r}</motion.span>
}

export function Ejemplo({ children = 'Datos de ejemplo' }) {
  return <span className="ejemplo">{children}</span>
}

// Convierte coordenadas de mundo del campo 3D a porcentajes de pantalla.
export function useMundo() {
  const [asp, setAsp] = useState(() => window.innerWidth / window.innerHeight)
  useEffect(() => {
    const f = () => setAsp(window.innerWidth / window.innerHeight)
    window.addEventListener('resize', f); return () => window.removeEventListener('resize', f)
  }, [])
  const hh = 10 * Math.tan((45 / 2) * Math.PI / 180)
  const hw = hh * asp
  return ([x, y]) => ({ left: `${50 + (x / hw) * 50}%`, top: `${50 - (y / hh) * 50}%` })
}

export function Icono({ d, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d.split('|').map((p, i) => <path key={i} d={p} />)}
    </svg>
  )
}

export const ICON = {
  copia: 'M8 8h11v13H8z|M5 16V3h11',
  ruta: 'M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z|M19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z|M7 17h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6',
  pago: 'M3 7h18v10H3z|M3 11h18|M7 15h3',
  caja: 'M3 8l9-5 9 5-9 5-9-5z|M3 8v8l9 5 9-5V8|M12 13v8',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z|M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  llave: 'M15 7a4 4 0 1 1-3.5 6H9l-2 2-2-2 2-2H11.5A4 4 0 0 1 15 7z',
  candado: 'M6 11h12v10H6z|M8 11V7a4 4 0 0 1 8 0v4',
  check: 'M5 12l5 5 9-11',
  x: 'M6 6l12 12|M18 6L6 18',
  tilde: 'M4 12c3-3 5 3 8 0s5 3 8 0',
  flecha: 'M5 12h14|M13 6l6 6-6 6',
}

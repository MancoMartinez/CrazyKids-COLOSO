import { motion } from 'framer-motion'

/* Los estratos entran en orden, no todos a la vez. El rótulo se
   descubre con un barrido lateral, el título sube y el cuerpo llega
   detrás. Cada capa se arma a la vista. */
export const surge = {
  oculto: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: .66, delay: .06 + i * .075, ease: [.16, 1, .3, 1] },
  }),
}

const barre = {
  oculto: { clipPath: 'inset(0 100% 0 0)', opacity: .4 },
  visible: {
    clipPath: 'inset(0 0% 0 0)', opacity: 1,
    transition: { duration: .7, ease: [.16, 1, .3, 1] },
  },
}

export function Seccion({ n, rotulo, titulo, children }) {
  return (
    <header className="col">
      <motion.div className="epi" variants={barre} initial="oculto" animate="visible">
        {n && <span className="n">Capa {n}</span>}
        {n && <span className="pt">·</span>}
        <span>{rotulo}</span>
      </motion.div>

      <motion.h2 className="h2" variants={surge} initial="oculto" animate="visible" custom={.4}>
        {titulo}
      </motion.h2>

      <motion.div variants={surge} initial="oculto" animate="visible" custom={1.2}>
        {children}
      </motion.div>

      <style>{`
        .epi .pt { color: var(--tinta-3); }
      `}</style>
    </header>
  )
}

/* Bloque de segundo orden. Entra después del encabezado y se puede
   escalonar con `i`. */
export function Estrato({ i = 2, children, ...resto }) {
  return (
    <motion.div variants={surge} initial="oculto" animate="visible" custom={i} {...resto}>
      {children}
    </motion.div>
  )
}

export function Nota({ rotulo, children }) {
  return (
    <motion.aside className="nota" variants={surge} initial="oculto" animate="visible" custom={2}>
      <span className="eyebrow" style={{ color: 'var(--vino)', display: 'block', marginBottom: 9 }}>
        {rotulo}
      </span>
      {children}
    </motion.aside>
  )
}

export function Tarjeta({ rol, titulo, idx, children, i = 0 }) {
  return (
    <motion.article
      className="tarjeta"
      variants={surge} initial="oculto" animate="visible" custom={i + 1}
      whileHover={{ y: -3, transition: { duration: .25 } }}
    >
      {idx && <span className="idx">{idx}</span>}
      <span className="eyebrow" style={{ display: 'block', marginBottom: 12 }}>{rol}</span>
      <h3 className="h3" style={{ marginBottom: 8 }}>{titulo}</h3>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--tinta-2)', lineHeight: 1.6 }}>{children}</p>
    </motion.article>
  )
}

export function Rejilla({ children, min = 244 }) {
  return (
    <div style={{
      display: 'grid', gap: 18, margin: '36px 0 0',
      gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`,
    }}>{children}</div>
  )
}

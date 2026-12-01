import { motion } from 'framer-motion'
import { ETAPAS } from '../datos.js'
import Ico from '../Iconos.jsx'

export function Cabecera({ rotulo, titulo, bajada, children }) {
  return (
    <header style={{ marginBottom: 30, display: 'flex', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
      <div>
        <p className="rot">{rotulo}</p>
        <h1 className="titulo" style={{ margin: '12px 0 8px' }}>{titulo}</h1>
        {bajada && <p className="bajada" style={{ fontSize: 16 }}>{bajada}</p>}
      </div>
      {children && <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>{children}</div>}
    </header>
  )
}

/** Las siete etapas de avance. Frío y perdido son salidas y no van aquí. */
export function Embudo({ etapa, conteo }) {
  return (
    <div className="embudo">
      {ETAPAS.map((nombre, i) => (
        <div key={nombre} className={`etapa ${i < etapa ? 'hecha' : ''} ${i === etapa ? 'hoy' : ''}`}>
          <b>{i < etapa ? <Ico n="visto" s={11} /> : i + 1}</b>
          <span>{nombre}{conteo && conteo[i] ? ` · ${conteo[i]}` : ''}</span>
        </div>
      ))}
    </div>
  )
}

export function Vacio({ icono = 'aviso', texto, accion }) {
  return (
    <div style={{ display: 'grid', gap: 14, justifyItems: 'start', padding: '28px 0' }}>
      <span className="icono" style={{ width: 40, height: 40 }}><Ico n={icono} s={20} /></span>
      <p className="menor" style={{ maxWidth: 460 }}>{texto}</p>
      {accion}
    </div>
  )
}

export function Entra({ children, retraso = 0, ...resto }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: retraso, ease: [0.32, 0.72, 0, 1] }} {...resto}>
      {children}
    </motion.div>
  )
}

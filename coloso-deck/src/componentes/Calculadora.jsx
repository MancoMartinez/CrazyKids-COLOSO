import { motion } from 'framer-motion'
import { useStore } from '../store.js'

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
})

function Campo({ id, etiqueta, pista, supuesto, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={id} style={{ fontSize: 12.5, color: 'var(--tinta-2)', fontWeight: 500 }}>
        {etiqueta}
      </label>
      {children}
      <span style={{
        fontFamily: 'var(--font-mono)', fontSize: 10,
        color: supuesto ? 'var(--vino)' : 'var(--tinta-2)',
      }}>{pista}</span>
    </div>
  )
}

function Resultado({ rotulo, valor, gana }) {
  return (
    <div>
      <span className="eyebrow" style={{ display: 'block', marginBottom: 6 }}>{rotulo}</span>
      <motion.span
        key={valor}
        initial={{ opacity: .4, y: 4 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: .28 }}
        style={{
          display: 'block', fontFamily: 'var(--font-serif)',
          fontSize: 'clamp(24px, 3.4vw, 33px)', lineHeight: 1.04,
          fontVariantNumeric: 'tabular-nums', letterSpacing: '-.025em',
          color: gana ? 'var(--verde)' : 'var(--tinta)',
        }}
      >{pesos.format(valor)}</motion.span>
    </div>
  )
}

const entrada = {
  fontFamily: 'var(--font-mono)', fontSize: 15.5, fontVariantNumeric: 'tabular-nums',
  padding: '9px 10px', border: '1px solid var(--linea)', borderRadius: 3,
  background: 'var(--papel)', color: 'var(--tinta)', width: '100%',
}

export default function Calculadora() {
  const { leads, ticket, cierre, mejora, setCampo } = useStore()

  const lim = (v, max) => {
    const n = parseFloat(v)
    if (isNaN(n) || n < 0) return 0
    return max !== undefined && n > max ? max : n
  }
  const L = lim(leads), T = lim(ticket)
  const C = lim(cierre, 100) / 100, M = lim(mejora, 100) / 100
  const cierreNuevo = Math.min(C * (1 + M), 1)
  const hoy = L * C * T
  const nuevo = L * cierreNuevo * T

  return (
    <div className="panel escuadra" style={{ margin: '38px 0 0' }}>
      <div style={{
        padding: '15px 22px', borderBottom: '1px solid var(--linea)',
        background: 'var(--sup-2)', display: 'flex',
        justifyContent: 'space-between', gap: 14, flexWrap: 'wrap',
      }}>
        <span className="eyebrow">Modelo de retorno · Ajustable en vivo</span>
        <span className="eyebrow">Pesos colombianos</span>
      </div>

      <div style={{
        display: 'grid', gap: 21, padding: 22,
        gridTemplateColumns: 'repeat(auto-fit, minmax(172px, 1fr))',
      }}>
        <Campo id="c-leads" etiqueta="Mayoristas que escriben al mes" pista="Dato de Crazy Kids">
          <input id="c-leads" type="number" min="0" step="1" style={entrada}
                 value={leads} onChange={(e) => setCampo('leads', e.target.value)} />
        </Campo>
        <Campo id="c-ticket" etiqueta="Ticket promedio por pedido" pista="Dato de Crazy Kids">
          <input id="c-ticket" type="number" min="0" step="50000" style={entrada}
                 value={ticket} onChange={(e) => setCampo('ticket', e.target.value)} />
        </Campo>
        <Campo id="c-cierre" etiqueta="Cierre actual, en porcentaje" pista="Dato de Crazy Kids">
          <input id="c-cierre" type="number" min="0" max="100" step="1" style={entrada}
                 value={cierre} onChange={(e) => setCampo('cierre', e.target.value)} />
        </Campo>
        <Campo id="c-mejora" supuesto
               etiqueta={`Mejora estimada en cierre: ${Math.round(M * 100)}%`}
               pista="Supuesto. Muévalo hasta donde le parezca defendible">
          <input id="c-mejora" type="range" min="0" max="60" step="1"
                 style={{ width: '100%', accentColor: 'var(--color-ck-violeta)' }}
                 value={mejora} onChange={(e) => setCampo('mejora', e.target.value)} />
        </Campo>
      </div>

      <div style={{
        borderTop: '1px solid var(--linea)', padding: '21px 22px',
        display: 'grid', gap: 18,
        gridTemplateColumns: 'repeat(auto-fit, minmax(178px, 1fr))',
      }}>
        <Resultado rotulo="Venta mensual hoy" valor={hoy} />
        <Resultado rotulo="Venta mensual con el sistema" valor={nuevo} />
        <Resultado rotulo="Diferencia al mes" valor={nuevo - hoy} gana />
        <Resultado rotulo="Diferencia al año" valor={(nuevo - hoy) * 12} gana />
      </div>
    </div>
  )
}

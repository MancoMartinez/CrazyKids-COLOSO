import { useMemo } from 'react'
import { scaleBand, scaleLinear, line, area, curveMonotoneX, max } from 'd3'
import { motion } from 'framer-motion'
import { useCK } from '../tienda.js'
import { ETAPAS, REFERENCIAS } from '../datos.js'
import { plata, numero } from '../util.jsx'
import { Cabecera, Entra } from './piezas.jsx'
import Ico from '../Iconos.jsx'

const SALIDA = [0.32, 0.72, 0, 1]

/* Barras horizontales de tiendas por etapa. d3 pone la escala, React
   pone los nodos: no hay dos librerías peleando por el mismo DOM. */
function PorEtapa({ conteo }) {
  const x = scaleLinear().domain([0, Math.max(1, max(conteo))]).range([0, 100])
  return (
    <div>
      {ETAPAS.map((e, i) => (
        <div key={e} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 30px', gap: 14, alignItems: 'center', padding: '8px 0' }}>
          <span className="menor">{e}</span>
          <div style={{ height: 9, borderRadius: 5, background: 'var(--canto-2)', overflow: 'hidden' }}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${conteo[i] ? x(conteo[i]) : 0}%` }}
              transition={{ duration: 0.85, delay: 0.05 * i, ease: SALIDA }}
              style={{ height: '100%', borderRadius: 5, background: 'var(--marca-h)' }} />
          </div>
          <span className="num menor" style={{ textAlign: 'right' }}>{conteo[i] || ''}</span>
        </div>
      ))}
    </div>
  )
}

/* La curva de tallas del pedido: barras más una línea suave por encima.
   Es el mismo dato que la escena 03 del cine. */
function Curva({ tallas, valores }) {
  const w = 560, h = 210, m = { t: 14, r: 8, b: 28, l: 8 }
  const x = scaleBand().domain(tallas).range([m.l, w - m.r]).padding(0.34)
  const y = scaleLinear().domain([0, Math.max(1, max(valores))]).nice().range([h - m.b, m.t])
  const pts = tallas.map((t, i) => [x(t) + x.bandwidth() / 2, y(valores[i])])
  const traza = line().curve(curveMonotoneX)(pts)
  const relleno = area().x((d) => d[0]).y0(h - m.b).y1((d) => d[1]).curve(curveMonotoneX)(pts)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%' }} role="img" aria-label="Curva de tallas del pedido">
      <defs>
        <linearGradient id="gCurva" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b54e2" stopOpacity=".38" />
          <stop offset="1" stopColor="#fb79be" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={relleno} fill="url(#gCurva)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.5 }} />
      {tallas.map((t, i) => (
        <motion.rect key={t} x={x(t)} width={x.bandwidth()} rx="4" fill="var(--vidrio-2)"
          initial={{ y: h - m.b, height: 0 }} animate={{ y: y(valores[i]), height: h - m.b - y(valores[i]) }}
          transition={{ duration: 0.7, delay: 0.05 * i, ease: SALIDA }} />
      ))}
      <motion.path d={traza} fill="none" stroke="#9b8bff" strokeWidth="1.5" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 0.35, ease: SALIDA }} />
      {tallas.map((t, i) => (
        <g key={`e${t}`}>
          <text x={x(t) + x.bandwidth() / 2} y={h - 9} textAnchor="middle" fill="var(--tinta-3)" fontSize="11" fontFamily="var(--mono)">{t}</text>
          <text x={x(t) + x.bandwidth() / 2} y={y(valores[i]) - 8} textAnchor="middle" fill="var(--tinta-2)" fontSize="11" fontFamily="var(--mono)">{valores[i] || ''}</text>
        </g>
      ))}
    </svg>
  )
}

export default function Resultados() {
  const { tiendas, pedido, bitacora } = useCK()
  const conteo = ETAPAS.map((_, i) => tiendas.filter((t) => t.etapa === i).length)

  const curva = useMemo(() => {
    if (!pedido) return null
    const p = REFERENCIAS.find((r) => r.ref === pedido.ref)
    const valores = p.tallas.map((t) =>
      p.colores.reduce((s, c) => s + (pedido.cant[`${c}|${t}`] || 0), 0))
    return { tallas: p.tallas, valores }
  }, [pedido])

  const exportar = () => {
    const filas = [['hora', 'tienda', 'evento'], ...bitacora.map((b) => [b.hora, b.tienda, b.que])]
    const csv = filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'crazykids-bitacora.csv'; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Resultados" titulo="Lo que dejó esta sesión"
        bajada="Cifras del recorrido de demostración. No son cifras de operación de Crazy Kids.">
        <button className="boton fantasma chico" onClick={exportar} disabled={!bitacora.length}>
          <Ico n="pedido" s={15} />Exportar CSV
        </button>
      </Cabecera>

      <Entra>
        <div className="cifras">
          <div><strong>{pedido ? numero(pedido.unidades) : 0}</strong><span>Unidades pedidas</span></div>
          <div><strong>{pedido ? plata(pedido.total) : plata(0)}</strong><span>Valor del pedido</span></div>
          <div><strong>{tiendas.filter((t) => t.etapa >= 5).length}</strong><span>Tiendas con venta</span></div>
          <div><strong>{bitacora.length}</strong><span>Eventos fechados</span></div>
        </div>
      </Entra>

      <div className="rejilla dos" style={{ marginTop: 20 }}>
        <Entra retraso={0.06}>
          <section className="panel">
            <h3>Curva del pedido</h3>
            <p className="menor" style={{ marginTop: 6, marginBottom: 20 }}>
              Unidades por talla, sumando todos los colores. El mismo dato de la escena 03 del cine.
            </p>
            {curva ? <Curva {...curva} /> : <p className="menor">Todavía no hay un pedido en esta sesión.</p>}
          </section>
        </Entra>

        <Entra retraso={0.12}>
          <section className="panel">
            <h3>Tiendas por etapa</h3>
            <p className="menor" style={{ marginTop: 6, marginBottom: 20 }}>Siete etapas de avance del tablero.</p>
            <PorEtapa conteo={conteo} />
          </section>
        </Entra>
      </div>

      <Entra retraso={0.18}>
        <section className="panel" style={{ marginTop: 20 }}>
          <h3 style={{ marginBottom: 18 }}>Bitácora completa</h3>
          {!bitacora.length && <p className="menor">Sin movimientos todavía.</p>}
          <ul className="bitacora">
            {bitacora.map((b, i) => (
              <li key={i}><time>{b.hora}</time><div><b>{b.tienda}</b><br /><span>{b.que}</span></div></li>
            ))}
          </ul>
        </section>
      </Entra>
    </div></main>
  )
}

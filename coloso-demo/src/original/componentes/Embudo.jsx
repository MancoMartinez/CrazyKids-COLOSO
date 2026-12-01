import { motion } from 'framer-motion'
import { RAYOS, RAYOS_EMBUDO, ETAPAS, hexEn, alturaDe } from '../data/marca.js'
import { PASOS } from '../data/circuito.js'

/* El logo convertido en instrumento, y debajo el embudo escrito.
   El chasis dibuja los quince rayos reales en tenue. Encima se
   encienden los siete del embudo, uno por etapa del CRM, coloreados
   por su altura: avanzar en el embudo es bajar por el degradado de la
   marca. La lista de etapas dice qué paso deja al cliente en cada una,
   así el número del paso y el número de la etapa dejan de ir sueltos.
   En SVG el eje Y baja igual que en la imagen, así que dy usa +sin. */

/* Primer paso que produce cada etapa. Sale de los datos, no de una
   tabla escrita a mano que se desincroniza al editar el circuito. */
const PASO_DE_ETAPA = ETAPAS.map((_, i) => {
  const k = PASOS.findIndex((p) => p.etapa === i && p.mueve)
  return k < 0 ? null : k + 1
})

/* Los ocho rayos que no son etapa. Se quedan de chasis mientras el
   embudo avanza y se encienden al llegar a la última etapa: la figura
   de marca solo cierra cuando el cliente vuelve a comprar. */
const ANGULOS_EMBUDO = new Set(RAYOS_EMBUDO.map(([deg]) => deg))

export default function Embudo({ etapa = 0, paso = 0 }) {
  const completo = etapa === ETAPAS.length - 1
  return (
    <aside className="embudo panel escuadra">
      <div className="panel-t">
        <span className="eyebrow">Embudo del CRM</span>
        <span className="mono cuenta">{etapa + 1}/{ETAPAS.length}</span>
      </div>

      <svg viewBox="-1.15 -1.15 2.3 2.3" className="instrumento"
           role="img" aria-label={`Etapa ${etapa + 1} de ${ETAPAS.length}: ${ETAPAS[etapa]}`}>
        {RAYOS.map(([deg, largo], i) => {
          const th = (deg * Math.PI) / 180
          const dx = Math.cos(th), dy = Math.sin(th)
          const esEtapa = ANGULOS_EMBUDO.has(deg)
          const cierra = completo && !esEtapa
          return (
            <motion.line key={`c${i}`}
              x1={dx * 0.21} y1={dy * 0.21}
              x2={dx * largo} y2={dy * largo}
              strokeLinecap="round"
              stroke={cierra ? hexEn(alturaDe(deg)) : 'currentColor'}
              style={{ color: 'var(--tinta-2)' }}
              initial={false}
              animate={{ opacity: cierra ? .72 : .12, strokeWidth: cierra ? 0.062 : 0.03 }}
              transition={{ duration: .55, delay: cierra ? .3 + i * .028 : 0, ease: [.16, 1, .3, 1] }} />
          )
        })}

        {RAYOS_EMBUDO.map(([deg, largo], i) => {
          const th = (deg * Math.PI) / 180
          const dx = Math.cos(th), dy = Math.sin(th)
          const on = i <= etapa
          const L = on ? largo : largo * 0.42
          return (
            <motion.line key={`e${i}`}
              x1={dx * 0.21} y1={dy * 0.21}
              stroke={hexEn(alturaDe(deg))} strokeLinecap="round"
              initial={{ x2: dx * L, y2: dy * L, opacity: on ? 1 : .18 }}
              animate={{
                x2: dx * L, y2: dy * L,
                opacity: on ? 1 : .18,
                strokeWidth: i === etapa ? 0.125 : on ? 0.085 : 0.042,
              }}
              transition={{ duration: .45, ease: [.16, 1, .3, 1], delay: on ? i * .035 : 0 }} />
          )
        })}

        <circle r={0.146} fill="none" strokeWidth={0.046} stroke="currentColor"
                style={{ color: 'var(--tinta-2)' }} />
        <path d="M -0.1 0 A 0.1 0.1 0 0 1 0.1 0 Z" fill="currentColor"
              style={{ color: 'var(--tinta-2)', opacity: .55 }} />
      </svg>

      <ol className="etapas">
        {ETAPAS.map((nombre, i) => {
          const alcanzada = i <= etapa
          const act = i === etapa
          const col = hexEn(alturaDe(RAYOS_EMBUDO[i][0]))
          const pn = [1, 2, 3, 4, 5, 6, 9][i]
          return (
            <li key={nombre} className={`et${act ? ' act' : ''}${alcanzada ? ' on' : ''}`}>
              <span className="bala" style={{
                background: alcanzada ? col : 'transparent',
                borderColor: alcanzada ? col : 'var(--linea-3)',
              }} />
              <span className="nm mono">{i + 1}</span>
              <span className="tx">{nombre}</span>
              {pn && <span className="pz mono">paso {String(pn).padStart(2, '0')}</span>}
              {act && (
                <motion.i layoutId="fila-etapa" className="fondo"
                          style={{ background: `color-mix(in srgb, ${col} 14%, transparent)` }}
                          transition={{ type: 'spring', stiffness: 400, damping: 36 }} />
              )}
            </li>
          )
        })}
      </ol>

      <div className="lectura">
        <span className="eyebrow">Lectura</span>
        <motion.p key={`${paso}-${etapa}`}
          initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .3 }}>
          El paso <b className="mono">{String(paso + 1).padStart(2, '0')}</b> deja al cliente
          en la etapa <b className="mono">{etapa + 1}</b> de {ETAPAS.length}:{' '}
          <b className="et-nom">{ETAPAS[etapa]}</b>.
          {completo && ' La demo registra intención de recompra. Verifica un segundo pago para contar otra venta.'}
        </motion.p>
      </div>

      <style>{`
        .embudo { position: sticky; top: 92px; }
        .embudo .cuenta { font-size: 11px; color: var(--tinta-2); font-variant-numeric: tabular-nums; }
        .embudo .instrumento { display: block; width: 62%; margin: 20px auto 6px; height: auto; }
        .embudo .etapas { list-style: none; margin: 8px 0 0; padding: 0; border-top: 1px solid var(--linea-2); }
        .embudo .et {
          position: relative; display: grid; align-items: center; gap: 9px;
          grid-template-columns: 9px 14px 1fr auto;
          padding: 8px 14px; border-bottom: 1px solid var(--linea-2);
          font-size: 13px; color: var(--tinta-3);
          transition: color .3s;
        }
        .embudo .et:last-child { border-bottom: 0; }
        .embudo .et.on { color: var(--tinta-2); }
        .embudo .et.act { color: var(--tinta); }
        .embudo .et > * { position: relative; z-index: 1; }
        .embudo .et .fondo { position: absolute; inset: 0; z-index: 0; display: block; }
        .embudo .bala { width: 9px; height: 9px; border-radius: 50%; border: 1px solid; transition: background .35s, border-color .35s; }
        .embudo .nm { font-size: 10.5px; color: var(--tinta-3); font-variant-numeric: tabular-nums; }
        .embudo .et.act .tx { font-variation-settings: "wdth" 100, "wght" 620; }
        .embudo .pz { font-size: 9.5px; color: var(--tinta-3); opacity: .75; }
        .embudo .lectura { padding: 13px 15px; border-top: 1px solid var(--linea); background: var(--sup-2); }
        .embudo .lectura p { margin: 5px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--tinta-2); }
        .embudo .lectura b { color: var(--tinta); }
        .embudo .lectura .et-nom { font-variation-settings: "wdth" 100, "wght" 640; }
      `}</style>
    </aside>
  )
}

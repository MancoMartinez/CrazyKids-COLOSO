import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SECCIONES } from '../data/secciones.js'
import { RAYOS, RAYOS_CAPAS, hexEn, alturaDe } from '../data/marca.js'
import { useStore } from '../store.js'

/* El núcleo. Cada capa recorrida enciende un rayo de la figura de
   marca, de la corona hacia los pies. La presentación deja de ser una
   pila de páginas: es una figura que se arma mientras avanza la
   reunión. Los ganchos de la izquierda conectan cada capa al centro.
   En SVG el eje Y baja igual que en la imagen del logo, así que dy
   usa +sin. */
export default function Nucleo({ indice }) {
  const nav = useNavigate()
  const recorridas = useStore((s) => s.recorridas)
  const capas = SECCIONES.slice(1)
  const vistas = capas.filter((_, i) => recorridas.includes(i + 1)).length
  /* Los cinco rayos que no son capa se encienden al recorrer el
     documento entero. La figura de marca queda completa solo al final. */
  const completo = vistas === capas.length
  const anguloDeCapa = new Set(RAYOS_CAPAS.map(([deg]) => deg))

  return (
    <nav className="nucleo" aria-label="Capas del documento">
      <svg viewBox="-1.2 -1.2 2.4 2.4" className="fig" aria-hidden="true">
        {RAYOS.map(([deg, largo], i) => {
          const th = (deg * Math.PI) / 180
          const dx = Math.cos(th), dy = Math.sin(th)
          const cierra = completo && !anguloDeCapa.has(deg)
          return (
            <motion.line key={`c${i}`}
              x1={dx * 0.22} y1={dy * 0.22} x2={dx * largo} y2={dy * largo}
              strokeLinecap="round"
              stroke={cierra ? hexEn(alturaDe(deg)) : 'currentColor'}
              style={{ color: 'var(--tinta-2)' }}
              initial={false}
              animate={{ opacity: cierra ? .7 : .13, strokeWidth: cierra ? 0.058 : 0.03 }}
              transition={{ duration: .5, delay: cierra ? .25 + i * .03 : 0, ease: [.16, 1, .3, 1] }} />
          )
        })}

        {RAYOS_CAPAS.map(([deg, largo], i) => {
          const th = (deg * Math.PI) / 180
          const dx = Math.cos(th), dy = Math.sin(th)
          const encendida = recorridas.includes(i + 1) || completo
          const activa = indice === i + 1
          const L = encendida ? largo : largo * 0.4
          return (
            <motion.line key={`r${i}`}
              x1={dx * 0.22} y1={dy * 0.22}
              stroke={hexEn(alturaDe(deg))} strokeLinecap="round"
              initial={{ x2: dx * 0.22, y2: dy * 0.22, opacity: 0 }}
              animate={{
                x2: dx * L, y2: dy * L,
                opacity: encendida ? (activa ? 1 : .78) : .16,
                strokeWidth: activa ? 0.115 : encendida ? 0.07 : 0.03,
              }}
              transition={{ type: 'spring', stiffness: 170, damping: 20 }} />
          )
        })}

        <circle r={0.152} fill="none" strokeWidth={0.045}
                stroke="currentColor" style={{ color: 'var(--tinta-2)', opacity: .8 }} />
        <motion.circle
          r={0.152} fill="none" strokeWidth={0.045} stroke="var(--color-ck-violeta)"
          key={indice}
          initial={{ scale: 1, opacity: .9 }} animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: .9, ease: 'easeOut' }} />
        <path d="M -0.104 0 A 0.104 0.104 0 0 1 0.104 0 Z" fill="currentColor"
              style={{ color: 'var(--tinta-2)', opacity: .6 }} />
      </svg>

      <div className="ncuenta mono">
        {String(vistas).padStart(2, '0')}<span>/{capas.length}</span>
      </div>

      <ol className="ncapas">
        <i className="hilo" />
        {capas.map((s, i) => {
          const k = i + 1
          const act = indice === k
          const enc = recorridas.includes(k)
          return (
            <li key={s.slug}>
              <button type="button" onClick={() => nav(s.ruta)}
                      aria-current={act ? 'true' : undefined} title={s.titulo}>
                <i className="gancho" style={{
                  width: act ? 26 : enc ? 14 : 8,
                  background: enc ? hexEn(alturaDe(RAYOS_CAPAS[i][0])) : 'var(--linea-3)',
                  opacity: enc ? 1 : .5,
                }} />
                <span className="et">
                  <b className="mono">{s.n || '··'}</b> {s.aporte || s.titulo}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <style>{`
        .nucleo {
          position: fixed; left: 14px; top: 50%; transform: translateY(-50%);
          z-index: 40; width: 46px; display: flex; flex-direction: column;
          align-items: flex-start; gap: 9px;
        }
        .nucleo .fig { width: 46px; height: 46px; display: block; overflow: visible; }
        .nucleo .ncuenta {
          font-size: 10.5px; color: var(--tinta); letter-spacing: .04em;
          padding-left: 2px; font-variant-numeric: tabular-nums;
        }
        .nucleo .ncuenta span { color: var(--tinta-3); }
        .nucleo .ncapas {
          list-style: none; margin: 2px 0 0; padding: 0 0 0 0;
          position: relative; display: flex; flex-direction: column; gap: 8px;
        }
        .nucleo .ncapas .hilo {
          position: absolute; left: 1px; top: -12px; bottom: 4px; width: 1px;
          background: linear-gradient(180deg, var(--linea-3), transparent);
          opacity: .55;
        }
        .nucleo .ncapas button {
          border: 0; padding: 2px 0; cursor: pointer; background: transparent;
          display: flex; align-items: center; gap: 9px;
        }
        .nucleo .gancho {
          display: block; height: 2px; border-radius: 2px; flex: none;
          transition: width .4s cubic-bezier(.16,1,.3,1), background .4s, opacity .3s;
        }
        .nucleo .ncapas button:hover .gancho { width: 26px; opacity: 1; }
        .nucleo .et {
          font-family: var(--font-sans); font-variation-settings: "wdth" 82, "wght" 500;
          font-size: 10.5px; color: var(--tinta-2); white-space: nowrap;
          opacity: 0; transform: translateX(-5px); pointer-events: none;
          transition: opacity .22s, transform .22s;
        }
        .nucleo .et b { color: var(--tinta-3); font-weight: 400; margin-right: 3px; }
        .nucleo .ncapas button:hover .et { opacity: 1; transform: none; }
        .nucleo .ncapas button[aria-current] .et { color: var(--tinta); }
        /* La etiqueta de la capa activa solo se queda fija cuando hay
           margen para ella. Debajo de eso invadiría la columna de
           texto. */
        @media (min-width: 1500px) {
          .nucleo .ncapas button[aria-current] .et { opacity: 1; transform: none; }
        }
        @media (max-width: 1240px) { .nucleo { display: none; } }
      `}</style>
    </nav>
  )
}

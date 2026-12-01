import { RAYOS, R_CABEZA, anchoDe } from './marca.js'

/* El logo en trazo, sin archivo de imagen. Misma geometría medida que
   usa la escena de partículas. En SVG el eje Y baja, igual que en la
   imagen original, así que el ángulo se usa tal cual. */
export default function Marca({ tam = 22 }) {
  return (
    <svg width={tam} height={tam * 0.95} viewBox="-1.06 -0.82 2.12 1.94" aria-hidden="true">
      <defs>
        <linearGradient id="ck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3939FF" />
          <stop offset=".52" stopColor="#8B54E2" />
          <stop offset="1" stopColor="#FB79BE" />
        </linearGradient>
      </defs>
      <g stroke="url(#ck)" strokeLinecap="round" fill="none">
        {RAYOS.map(([deg, largo]) => {
          const t = (deg * Math.PI) / 180
          const dx = Math.cos(t), dy = Math.sin(t)
          const r0 = R_CABEZA + 0.03
          return (
            <line key={deg} x1={dx * r0} y1={dy * r0} x2={dx * largo} y2={dy * largo}
                  strokeWidth={anchoDe([deg, largo]) * 0.82} />
          )
        })}
        <circle cx="0" cy="0" r={R_CABEZA * 0.92} strokeWidth="0.055" />
      </g>
    </svg>
  )
}

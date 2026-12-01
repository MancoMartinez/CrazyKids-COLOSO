import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { motion, useInView } from 'framer-motion'

/* El cruce, en dos carriles.
   La versión anterior dibujaba las dos series como una sola línea en V
   con escalas distintas. Eso lee como un dato único que baja y sube, y
   no lo es. Aquí cada serie tiene su carril, su rango de años y su
   propia escala declarada. La forma de cada carril dice la dirección.
   Las cifras de los extremos van en placas con marco, no flotando
   sobre el trazo. */

const CARRILES = [
  {
    id: 'cae',
    rotulo: 'Nacimientos al año · Colombia',
    escala: 'DANE · registro civil',
    dom: [400000, 760000],
    delta: '−39,3% en diecisiete años',
    baja: true,
    puntos: [
      { anio: 2008, v: 715000, etiq: '715.000', sub: 'nacimientos registrados' },
      { anio: 2025, v: 433678, etiq: '433.678', sub: 'el nivel más bajo de la década' },
    ],
    grad: [['#3939FF', 0], ['#8E3B55', 1]],
  },
  {
    id: 'sube',
    rotulo: 'Mercado de ropa infantil · Colombia',
    escala: 'USD, proyección 2,70% anual',
    dom: [1.30, 1.95],
    delta: '+30,7% proyectado a diez años',
    baja: false,
    puntos: [
      { anio: 2025, v: 1.40, etiq: 'USD 1,40 mm', sub: 'cierre medido de 2025' },
      { anio: 2035, v: 1.83, etiq: 'USD 1,83 mm', sub: 'proyección a 2035' },
    ],
    grad: [['#8B54E2', 0], ['#FB79BE', 1]],
  },
]

const W = 900, H = 400
const X0 = 62, X1 = 838
const BANDA = { cae: [46, 152], sube: [234, 340] }
const BASE = { cae: 176, sube: 364 }

/* Coordenadas de las placas de cifra, en el sistema del viewBox. Van
   ancladas por borde, nunca por traslación: framer-motion escribe el
   `transform` del elemento para animarlo y se lleva por delante
   cualquier translate que venga del CSS. */
const PLACAS = [
  { carril: 'cae',  p: 0, lado: 'izq', y: 46 },
  { carril: 'cae',  p: 1, lado: 'der', y: 118 },
  { carril: 'sube', p: 0, lado: 'izq', y: 296 },
  { carril: 'sube', p: 1, lado: 'der', y: 272 },
]

export default function Cruce() {
  const caja = useRef(null)
  const svgRef = useRef(null)
  const enVista = useInView(caja, { once: true, margin: '-12% 0px' })

  useEffect(() => {
    if (!enVista || !svgRef.current) return
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()
    const defs = svg.append('defs')

    CARRILES.forEach((c, ci) => {
      const [y1, y0] = [BANDA[c.id][1], BANDA[c.id][0]]
      const x = d3.scaleLinear()
        .domain(d3.extent(c.puntos, (d) => d.anio)).range([X0, X1])
      const y = d3.scaleLinear().domain(c.dom).range([y1, y0])
      const base = BASE[c.id]
      const retardo = 220 + ci * 760

      const g = defs.append('linearGradient').attr('id', `g-${c.id}`)
        .attr('x1', 0).attr('x2', 1).attr('y1', 0).attr('y2', 0)
      c.grad.forEach(([col, off]) =>
        g.append('stop').attr('offset', off).attr('stop-color', col))

      const gr = defs.append('linearGradient').attr('id', `r-${c.id}`)
        .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1)
      gr.append('stop').attr('offset', 0).attr('stop-color', c.grad[c.baja ? 0 : 1][0]).attr('stop-opacity', .22)
      gr.append('stop').attr('offset', 1).attr('stop-color', c.grad[c.baja ? 0 : 1][0]).attr('stop-opacity', 0)

      // Retícula: cinco marcas de altura, tenues, dentro de la banda.
      const paso = (y1 - y0) / 4
      for (let k = 0; k <= 4; k++) {
        svg.append('line')
          .attr('x1', X0).attr('x2', X1).attr('y1', y0 + paso * k).attr('y2', y0 + paso * k)
          .attr('stroke', 'currentColor').attr('opacity', 0)
          .attr('class', 'reticula')
          .transition().delay(retardo + k * 45).duration(360)
          .attr('opacity', k === 4 ? .16 : .07)
      }

      // Base del carril con marcas de medición.
      svg.append('line')
        .attr('x1', X0).attr('x2', X1).attr('y1', base).attr('y2', base)
        .attr('stroke', 'currentColor').attr('class', 'eje').attr('opacity', .3)

      c.puntos.forEach((d) => {
        svg.append('line')
          .attr('x1', x(d.anio)).attr('x2', x(d.anio))
          .attr('y1', base - 5).attr('y2', base + 5)
          .attr('stroke', 'currentColor').attr('class', 'eje').attr('opacity', .45)
        svg.append('text').attr('class', 'anio')
          .attr('x', x(d.anio)).attr('y', base + 21)
          .attr('text-anchor', d.anio === c.puntos[0].anio ? 'start' : 'end')
          .text(d.anio)
      })

      // Área bajo el trazo. Aparece después de la línea.
      const area = d3.area().x((d) => x(d.anio)).y0(base).y1((d) => y(d.v))
      svg.append('path').datum(c.puntos)
        .attr('d', area).attr('fill', `url(#r-${c.id})`).attr('opacity', 0)
        .transition().delay(retardo + 620).duration(520).attr('opacity', 1)

      const linea = d3.line().x((d) => x(d.anio)).y((d) => y(d.v))
      const path = svg.append('path').datum(c.puntos)
        .attr('fill', 'none').attr('stroke', `url(#g-${c.id})`)
        .attr('stroke-width', 7).attr('stroke-linecap', 'round')
        .attr('d', linea)
      const largo = path.node().getTotalLength()
      path.attr('stroke-dasharray', largo).attr('stroke-dashoffset', largo)
        .transition().delay(retardo).duration(900).ease(d3.easeCubicInOut)
        .attr('stroke-dashoffset', 0)

      c.puntos.forEach((d, i) => {
        svg.append('circle')
          .attr('cx', x(d.anio)).attr('cy', y(d.v)).attr('r', 0)
          .attr('fill', c.grad[i][0])
          .transition().delay(retardo + (i === 0 ? 60 : 880)).duration(320)
          .ease(d3.easeBackOut).attr('r', 6)
      })
    })
  }, [enVista])

  return (
    <motion.figure
      ref={caja} className="panel escuadra cruce"
      initial={{ opacity: 0, y: 18 }}
      animate={enVista ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: .6, ease: [.16, 1, .3, 1] }}
    >
      <div className="panel-t">
        <span className="eyebrow">El cruce · dos series independientes</span>
        <span className="eyebrow" style={{ color: 'var(--tinta-3)' }}>2008 · 2035</span>
      </div>

      <div className="lienzo">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
             role="img"
             aria-label="Los nacimientos caen 39,3% entre 2008 y 2025. El mercado de ropa infantil sube 30,7% proyectado entre 2025 y 2035." />

        {CARRILES.map((c, ci) => (
          <motion.div key={c.id} className="cabecera"
            style={{ top: `${(BANDA[c.id][0] - 26) / H * 100}%` }}
            initial={{ opacity: 0, x: -8 }}
            animate={enVista ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: .1 + ci * .76, duration: .5 }}>
            <span className="eyebrow">{c.rotulo}</span>
            <span className="esc mono">{c.escala}</span>
          </motion.div>
        ))}

        {CARRILES.map((c, ci) => (
          <motion.div key={`d-${c.id}`}
            className={`delta ${c.baja ? 'baja' : 'alza'} ${c.baja ? 'izq' : 'der'}`}
            style={{ top: `${(BASE[c.id] - 32) / H * 100}%` }}
            initial={{ opacity: 0, y: 6 }}
            animate={enVista ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 1.35 + ci * .76, duration: .45 }}>
            {c.delta}
          </motion.div>
        ))}

        {PLACAS.map((pl, i) => {
          const c = CARRILES.find((x) => x.id === pl.carril)
          const d = c.puntos[pl.p]
          const ci = CARRILES.indexOf(c)
          return (
            <motion.div key={`${pl.carril}-${pl.p}`}
              className={`placa ${pl.lado}`}
              style={{
                [pl.lado === 'izq' ? 'left' : 'right']: `${X0 / W * 100}%`,
                top: `${pl.y / H * 100}%`,
                [pl.lado === 'izq' ? 'borderLeftColor' : 'borderRightColor']: c.grad[pl.p][0],
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={enVista ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: .55 + ci * .76 + pl.p * .42, duration: .45, ease: [.16, 1, .3, 1] }}>
              <span className="v">{d.etiq}</span>
              <span className="s">{d.sub}</span>
            </motion.div>
          )
        })}
      </div>

      <figcaption className="pie-cruce">
        Cada carril lleva su propia escala y su propio rango de años. El diagrama muestra
        dirección. Comparar la altura de un carril contra el otro no significa nada.
      </figcaption>

      <style>{`
        .cruce { margin: 40px 0 0; }
        .cruce .lienzo { position: relative; padding: 4px 0 0; }
        .cruce .lienzo svg { display: block; width: 100%; height: auto; color: var(--tinta-2); }
        .cruce .reticula, .cruce .eje { stroke: currentColor; }
        .cruce .anio {
          font-family: var(--font-mono); font-size: 11px; letter-spacing: .06em;
          fill: var(--tinta-3);
        }
        .cruce .cabecera {
          position: absolute; left: 6.9%; display: flex; align-items: baseline; gap: 10px;
          white-space: nowrap;
        }
        .cruce .cabecera .esc { font-size: 10px; color: var(--tinta-3); }
        .cruce .delta {
          position: absolute; font-family: var(--font-sans);
          font-variation-settings: "wdth" 80, "wght" 600; font-size: 11px;
          letter-spacing: .1em; text-transform: uppercase;
          padding: 3px 9px; border: 1px solid var(--linea);
          background: var(--sup); white-space: nowrap;
        }
        .cruce .delta.izq { left: 6.9%; }
        .cruce .delta.der { right: 6.9%; }
        .cruce .delta.baja { color: var(--vino); }
        .cruce .delta.alza { color: var(--color-ck-violeta); }
        .cruce .placa {
          position: absolute; display: flex; flex-direction: column; gap: 1px;
          background: color-mix(in srgb, var(--sup) 92%, transparent);
          border: 1px solid var(--linea);
          padding: 7px 12px 8px; backdrop-filter: blur(4px); white-space: nowrap;
        }
        .cruce .placa.izq { border-left-width: 3px; }
        .cruce .placa.der { border-right-width: 3px; }
        .cruce .placa .v {
          font-family: var(--font-serif); font-size: clamp(18px, 2.3vw, 25px);
          line-height: 1.05; letter-spacing: -.025em; color: var(--tinta);
          font-variant-numeric: tabular-nums;
          font-variation-settings: "opsz" 144, "wght" 400, "SOFT" 10, "WONK" 0;
        }
        .cruce .placa .s {
          font-size: 11px; color: var(--tinta-2); line-height: 1.3;
          font-variation-settings: "wdth" 90, "wght" 400;
        }
        .cruce .pie-cruce {
          margin: 0; padding: 12px 16px; border-top: 1px solid var(--linea);
          font-family: var(--font-mono); font-size: 11px; line-height: 1.55;
          color: var(--tinta-3); max-width: 78ch;
        }
        @media (max-width: 820px) {
          .cruce .placa { padding: 5px 8px; }
          .cruce .placa .s { display: none; }
          .cruce .cabecera .esc, .cruce .delta { display: none; }
        }
      `}</style>
    </motion.figure>
  )
}

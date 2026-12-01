import { useEffect, useState, useMemo } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import * as Tooltip from '@radix-ui/react-tooltip'

import Escena from './escena/Escena.jsx'
import { FORMA_POR_SECCION } from './escena/formas.js'
import { SECCIONES } from './data/secciones.js'
import { hexEn } from './data/marca.js'
import { useStore } from './store.js'

import Barra from './componentes/Barra.jsx'
import Nucleo from './componentes/Nucleo.jsx'
import Paleta from './componentes/Paleta.jsx'

import Portada from './vistas/Portada.jsx'
import Partida from './vistas/Partida.jsx'
import Mercado from './vistas/Mercado.jsx'
import Canal from './vistas/Canal.jsx'
import Pdf from './vistas/Pdf.jsx'
import Sistema from './vistas/Sistema.jsx'
import Circuito from './vistas/Circuito.jsx'
import Roles from './vistas/Roles.jsx'
import Numero from './vistas/Numero.jsx'
import Falta from './vistas/Falta.jsx'
import FuentesVista from './vistas/Fuentes.jsx'

const VISTAS = {
  portada: Portada, partida: Partida, mercado: Mercado, canal: Canal,
  pdf: Pdf, sistema: Sistema, circuito: Circuito, roles: Roles,
  numero: Numero, falta: Falta, fuentes: FuentesVista,
}

/* El corte entre capas. Cuatro bandas barren la pantalla con un
   retardo distinto y cada una lleva en su filo el color que le toca en
   el degradado vertical de la marca. Al pasar, las cuatro reconstruyen
   la figura de color de arriba abajo. Primero crecen desde la
   izquierda y después salen por la derecha, así el filo de color viaja
   con el borde en vez de quedarse pegado al elemento. Dura menos de un
   segundo: en una reunión en vivo nadie espera una transición. */
function Corte({ sello }) {
  return (
    <div className="corte" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => {
        const c = hexEn(1 - i / 3)
        return (
          <motion.i
            key={`${sello}-${i}`}
            style={{
              top: `${i * 25}%`, originX: 0,
              background: `linear-gradient(90deg,
                color-mix(in srgb, var(--papel) 97%, transparent) 0%,
                color-mix(in srgb, var(--papel) 97%, transparent) 62%,
                color-mix(in srgb, ${c} 34%, var(--papel)) 93%,
                ${c} 100%)`,
            }}
            initial={{ scaleX: 0, x: '0%' }}
            animate={{ scaleX: [0, 1, 1, 1], x: ['0%', '0%', '0%', '104%'] }}
            transition={{
              duration: .8, times: [0, .42, .5, 1],
              delay: i * .055, ease: [.7, 0, .25, 1],
            }}
          />
        )
      })}
      <style>{`
        .corte { position: fixed; inset: 0; z-index: 60; pointer-events: none; }
        .corte i { position: absolute; left: 0; width: 100%; height: 25.4%; display: block; }
      `}</style>
    </div>
  )
}

export default function App() {
  const loc = useLocation()
  const nav = useNavigate()
  const [paleta, setPaleta] = useState(false)
  const tema = useStore((s) => s.tema)
  const alternarTema = useStore((s) => s.alternarTema)
  const setSeccion = useStore((s) => s.setSeccion)

  const indice = useMemo(() => {
    const i = SECCIONES.findIndex((s) => s.ruta === loc.pathname)
    return i < 0 ? 0 : i
  }, [loc.pathname])

  const actual = SECCIONES[indice]
  const esPortada = actual.slug === 'portada'
  const forma = FORMA_POR_SECCION[actual.slug] || 'logo'

  useEffect(() => { document.documentElement.setAttribute('data-tema', tema) }, [tema])
  useEffect(() => { setSeccion(indice) }, [indice, setSeccion])
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [loc.pathname])

  const ir = (i) => {
    const j = Math.max(0, Math.min(SECCIONES.length - 1, i))
    nav(SECCIONES[j].ruta)
  }

  useEffect(() => {
    const onKey = (e) => {
      const t = e.target.tagName
      if (t === 'INPUT' || t === 'TEXTAREA') return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setPaleta(true); return
      }
      if (paleta) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); ir(indice + 1) }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); ir(indice - 1) }
      else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.()
        else document.exitFullscreen?.()
      } else if (e.key.toLowerCase() === 't') alternarTema()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [indice, paleta, alternarTema])

  const sig = SECCIONES[indice + 1]
  const ant = SECCIONES[indice - 1]

  return (
    <Tooltip.Provider>
      <Escena forma={forma} modo={esPortada ? 'portada' : 'documento'} />

      {!esPortada && <Barra indice={indice} abrirPaleta={() => setPaleta(true)} />}
      {!esPortada && <Nucleo indice={indice} />}
      <Paleta abierta={paleta} setAbierta={setPaleta} />

      <AnimatePresence mode="wait">
        <Corte key={`corte-${loc.pathname}`} sello={loc.pathname} />
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.main
          key={loc.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: .2, delay: esPortada ? 0 : .16 }}
          className={esPortada ? 'lienzo-portada' : 'lienzo-doc'}
        >
          {!esPortada && (
            <span className="fantasma" aria-hidden="true">{actual.n || '··'}</span>
          )}

          <Routes location={loc}>
            {SECCIONES.map((s) => {
              const V = VISTAS[s.slug]
              return <Route key={s.slug} path={s.ruta} element={<V />} />
            })}
            <Route path="*" element={<Portada />} />
          </Routes>

          {!esPortada && (
            <nav className="pasar">
              <button type="button" onClick={() => ir(indice - 1)} disabled={indice <= 1}>
                <span className="dir mono">← capa anterior</span>
                <span className="tt">{indice > 1 ? ant.titulo : 'Portada'}</span>
              </button>
              <button type="button" className="der" onClick={() => ir(indice + 1)}
                      disabled={indice >= SECCIONES.length - 1}>
                <span className="dir mono">siguiente capa →</span>
                <span className="tt">{sig ? sig.titulo : 'Fin'}</span>
                <span className="ap">{sig ? sig.aporte : ''}</span>
              </button>
            </nav>
          )}
        </motion.main>
      </AnimatePresence>

      <style>{`
        .lienzo-portada { position: relative; z-index: 2; }
        .lienzo-doc {
          position: relative; z-index: 2;
          max-width: 1130px; margin: 0 auto;
          padding: clamp(40px, 6vw, 70px) clamp(20px, 4vw, 52px) 110px;
          min-height: 100svh;
        }
        .fantasma {
          position: absolute; right: clamp(8px, 3vw, 40px); top: 4px;
          font-family: var(--font-serif); font-size: clamp(120px, 21vw, 250px);
          line-height: .78; letter-spacing: -.06em; color: var(--tinta);
          opacity: .045; pointer-events: none; user-select: none; z-index: -1;
          font-variation-settings: "opsz" 144, "wght" 600, "SOFT" 0, "WONK" 1;
        }
        .pasar {
          display: flex; justify-content: space-between; gap: 18px;
          margin-top: 70px; padding-top: 20px;
          border-top: 1px solid var(--linea);
        }
        .pasar button {
          display: flex; flex-direction: column; gap: 3px; align-items: flex-start;
          font: inherit; color: inherit; background: none; border: 0; cursor: pointer;
          padding: 6px 0; text-align: left; max-width: 46%;
        }
        .pasar .der { align-items: flex-end; text-align: right; }
        .pasar .dir { font-size: 10px; letter-spacing: .12em; color: var(--tinta-3); text-transform: uppercase; }
        .pasar .tt {
          font-family: var(--font-serif); font-size: 19px; letter-spacing: -.02em;
          font-variation-settings: "opsz" 40, "wght" 420, "SOFT" 20, "WONK" 0;
          transition: color .2s;
        }
        .pasar .ap {
          font-size: 12px; color: var(--tinta-3);
          font-variation-settings: "wdth" 88, "wght" 400;
        }
        .pasar button:hover:not(:disabled) .tt { color: var(--vino); }
        .pasar button:disabled { opacity: .28; cursor: default; }
      `}</style>
    </Tooltip.Provider>
  )
}

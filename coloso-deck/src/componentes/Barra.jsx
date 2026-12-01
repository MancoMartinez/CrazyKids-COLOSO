import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SECCIONES } from '../data/secciones.js'
import { useStore } from '../store.js'

/* La barra dice en qué capa va la reunión y cuánto falta. La línea
   inferior avanza con el degradado de la marca: al llegar al final,
   la figura está completa de azul a rosa. */
export default function Barra({ indice, abrirPaleta }) {
  const nav = useNavigate()
  const alternarTema = useStore((s) => s.alternarTema)
  const total = SECCIONES.length - 1
  const avance = indice / total

  return (
    <nav className="barra">
      <button className="b-marca" type="button" onClick={() => nav('/')}>
        <i className="disco" /> Crazy Kids Conectado
      </button>

      <div className="b-nav">
        {SECCIONES.slice(1).map((s, i) => (
          <Link key={s.slug} to={s.ruta} className={indice === i + 1 ? 'act' : ''}>
            {s.n ? <b className="mono">{s.n}</b> : null}{s.titulo}
          </Link>
        ))}
      </div>

      <button className="bt" type="button" onClick={abrirPaleta}>Buscar <kbd>⌘K</kbd></button>
      <button className="bt" type="button" onClick={alternarTema} aria-label="Cambiar tema">Tema</button>

      <motion.i className="avance" aria-hidden
                animate={{ scaleX: avance }}
                transition={{ type: 'spring', stiffness: 120, damping: 24 }} />

      <style>{`
        .barra {
          position: sticky; top: 0; z-index: 50;
          display: flex; align-items: center; gap: 14px;
          padding: 10px clamp(20px, 4vw, 52px);
          background: color-mix(in srgb, var(--papel) 84%, transparent);
          backdrop-filter: blur(16px); border-bottom: 1px solid var(--linea);
        }
        .barra .avance {
          position: absolute; left: 0; right: 0; bottom: -1px; height: 2px;
          background: var(--grad-h); transform-origin: left; display: block;
        }
        .b-marca {
          display: flex; align-items: center; gap: 10px; white-space: nowrap;
          font-family: var(--font-sans); font-variation-settings: "wdth" 74, "wght" 700;
          font-size: 11px; letter-spacing: .18em;
          text-transform: uppercase; background: none; border: 0; cursor: pointer;
          color: var(--tinta);
        }
        .b-marca .disco {
          width: 16px; height: 16px; border-radius: 50%; background: var(--grad); flex: none;
        }
        .b-nav { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; margin-left: auto; }
        .b-nav::-webkit-scrollbar { display: none; }
        .b-nav a {
          display: flex; align-items: baseline; gap: 6px;
          font-family: var(--font-sans); font-variation-settings: "wdth" 82, "wght" 500;
          font-size: 11.5px; color: var(--tinta-3);
          text-decoration: none; padding: 5px 9px; white-space: nowrap;
          border-bottom: 2px solid transparent; transition: color .2s, border-color .2s;
        }
        .b-nav a b { font-size: 10px; font-weight: 400; opacity: .7; }
        .b-nav a:hover { color: var(--tinta); }
        .b-nav a.act { color: var(--tinta); border-bottom-color: var(--color-ck-violeta); }
        .b-nav a.act b { opacity: 1; color: var(--color-ck-violeta); }
        .bt {
          border: 1px solid var(--linea); background: var(--sup); color: var(--tinta-2);
          font-family: var(--font-mono); font-size: 10.5px; padding: 6px 10px;
          cursor: pointer; white-space: nowrap;
          transition: color .2s, border-color .2s;
        }
        .bt:hover { color: var(--tinta); border-color: var(--linea-3); }
        .bt kbd { font-family: inherit; opacity: .55; }
        @media (max-width: 860px) { .b-nav { display: none; } }
      `}</style>
    </nav>
  )
}

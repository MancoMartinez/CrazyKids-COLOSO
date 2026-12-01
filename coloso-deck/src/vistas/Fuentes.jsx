import { motion } from 'framer-motion'
import { Seccion, surge } from '../componentes/Bloques.jsx'
import { FUENTES } from '../data/fuentes.js'

export default function Fuentes() {
  return (
    <>
      <Seccion rotulo="Fuentes" titulo="De dónde sale cada cifra">
        <p className="entrada">
          Toda cifra de este documento tiene origen verificable. Los datos de operación de Crazy
          Kids no aparecen porque no los tengo, y quedan marcados como supuestos donde hicieron
          falta.
        </p>
      </Seccion>

      <ol className="fuentes">
        {FUENTES.map((f, i) => (
          <motion.li key={f.id} variants={surge} initial="oculto" animate="visible" custom={i % 4}>
            <span className="num">{f.id}</span>
            <div>
              <cite>{f.cita}</cite>. {f.detalle}
              <br />
              <a href={f.url} target="_blank" rel="noreferrer">{f.host}</a>
            </div>
          </motion.li>
        ))}
      </ol>

      <div className="pie">
        <span>Crazy Kids · Documento de decisión · Septiembre 2026</span>
        <span>← → cambian de sección · ⌘K busca · F pantalla completa · T tema</span>
      </div>

      <style>{`
        .fuentes { list-style: none; padding: 0; margin: 32px 0 0; }
        .fuentes li {
          display: grid; grid-template-columns: 30px 1fr; gap: 11px;
          padding: 11px 0; border-bottom: 1px solid var(--linea-2);
          font-size: 13px; line-height: 1.5;
        }
        .fuentes .num { font-family: var(--font-mono); font-size: 10.5px; color: var(--azul); padding-top: 3px; }
        .fuentes cite {
          font-style: normal; color: var(--tinta); font-weight: 400;
          font-variation-settings: "wdth" 96, "wght" 600;
        }
        .fuentes a { color: var(--tinta-2); text-decoration: none; border-bottom: 1px solid var(--linea); word-break: break-word; }
        .fuentes a:hover { color: var(--azul); border-color: var(--azul); }
        .pie {
          margin-top: 60px; padding-top: 22px; border-top: 1px solid var(--linea);
          font-family: var(--font-mono); font-size: 10.5px; color: var(--tinta-3);
          display: flex; justify-content: space-between; gap: 14px; flex-wrap: wrap;
        }
      `}</style>
    </>
  )
}

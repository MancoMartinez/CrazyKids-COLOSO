import { motion } from 'framer-motion'
import { Seccion, surge } from '../componentes/Bloques.jsx'
import { PENDIENTES } from '../data/circuito.js'

export default function Falta() {
  const mios = PENDIENTES.filter((p) => p.de === 'yo').length
  return (
    <>
      <Seccion n="09" rotulo="Lo que falta" titulo={<>Lo pendiente, <em>dicho sin adornos</em></>}>
        <p className="entrada">
          El sistema está en producción y el circuito funciona completo.
        </p>
        <p className="p">
          Quedan cinco tareas para que opere con datos reales frente a clientes reales.
          Tres dependen de Crazy Kids. {mios === 2 ? 'Dos dependen de mí.' : `${mios} dependen de mí.`}
        </p>
      </Seccion>

      <ol className="lista">
        {PENDIENTES.map((p, i) => (
          <motion.li key={p.titulo} variants={surge} initial="oculto" animate="visible" custom={i + 1}>
            <span className="cn mono">{String(i + 1).padStart(2, '0')}</span>
            <span className={`tag ${p.de}`}>{p.de === 'cli' ? 'Crazy Kids' : 'Desarrollo'}</span>
            <div>
              <b>{p.titulo}</b>
              <p>{p.texto}</p>
            </div>
          </motion.li>
        ))}
      </ol>

      <style>{`
        .lista { list-style: none; padding: 0; margin: 36px 0 0; border-top: 1px solid var(--linea-3); }
        .lista li {
          display: grid; grid-template-columns: 34px 104px 1fr; gap: 16px;
          padding: 17px 0; border-bottom: 1px solid var(--linea-2); align-items: start;
        }
        .lista .cn { font-size: 11px; color: var(--tinta-3); padding-top: 2px; }
        .lista b {
          font-size: 15px; font-variation-settings: "wdth" 96, "wght" 620;
          font-weight: 400; letter-spacing: -.01em;
        }
        .lista p { margin: 4px 0 0; font-size: 13.5px; color: var(--tinta-2); max-width: 60ch; }
        .tag {
          font-family: var(--font-sans); font-variation-settings: "wdth" 74, "wght" 640;
          font-size: 10px; letter-spacing: .13em; text-transform: uppercase;
          padding: 4px 8px; text-align: center; white-space: nowrap; margin-top: 1px;
        }
        .tag.cli { color: var(--vino); background: color-mix(in srgb, var(--vino) 13%, transparent); }
        .tag.yo  { color: var(--azul); background: color-mix(in srgb, var(--azul) 15%, transparent); }
        @media (max-width: 720px) {
          .lista li { grid-template-columns: 34px 1fr; }
          .tag { justify-self: start; grid-column: 2; }
          .lista li > div { grid-column: 2; }
        }
      `}</style>
    </>
  )
}

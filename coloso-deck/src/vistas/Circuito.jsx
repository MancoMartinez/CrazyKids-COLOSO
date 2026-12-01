import { useState } from 'react'
import { motion } from 'framer-motion'
import { Seccion, Nota, Estrato } from '../componentes/Bloques.jsx'
import Embudo from '../componentes/Embudo.jsx'
import { PASOS } from '../data/circuito.js'
import { ETAPAS, RAYOS_EMBUDO, hexEn, alturaDe } from '../data/marca.js'

export default function Circuito() {
  const [activo, setActivo] = useState(0)
  const p = PASOS[activo]

  return (
    <>
      <Seccion n="06" rotulo="El circuito" titulo={<>De un saludo a un <em>cliente que repite</em></>}>
        <p className="entrada">
          Nueve pasos, siete etapas. Toque cualquier paso y la columna de la derecha muestra
          dónde queda el cliente.
        </p>
        <p className="p">
          Dos pasos no mueven la etapa y quedan marcados como tales. Un tablero que finge avance
          no sirve para pronosticar nada.
        </p>
      </Seccion>

      <Estrato className="circ" i={2}>
        <ol className="pasos">
          {PASOS.map((s, i) => {
            const act = i === activo
            const col = hexEn(alturaDe(RAYOS_EMBUDO[s.etapa][0]))
            return (
              <li key={i}>
                <button type="button"
                        className={`paso${act ? ' act' : ''}`}
                        onClick={() => setActivo(i)}
                        aria-pressed={act}>
                  <span className="carril">
                    <i className="nodo" style={{
                      background: i <= activo ? col : 'var(--sup)',
                      borderColor: i <= activo ? col : 'var(--linea-3)',
                    }} />
                    <b className="np mono">{String(i + 1).padStart(2, '0')}</b>
                  </span>

                  <span className="cp">
                    <span className="fila">
                      <span className={`quien ${s.quien}`}>{s.rol}</span>
                      <span className="motor mono">{s.motor}</span>
                      <span className={`salto${s.mueve ? '' : ' quieto'}`}
                            style={s.mueve ? { color: col, borderColor: col } : undefined}>
                        {s.mueve ? `→ etapa ${s.etapa + 1} · ${ETAPAS[s.etapa]}` : 'no mueve la etapa'}
                      </span>
                    </span>
                    <span className="h3">{s.titulo}</span>
                    <span className="tx">{s.texto}</span>
                  </span>

                  {act && (
                    <motion.i layoutId="marca-paso" className="marca"
                              transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
                  )}
                </button>
              </li>
            )
          })}
        </ol>

        <Embudo etapa={p.etapa} paso={activo} />
      </Estrato>

      <div className="col">
        <Nota rotulo="Lo que esto elimina">
          <p className="p">
            El mensaje de voz con el pedido. La libreta. La hoja de cálculo paralela. La pregunta
            de <em>¿a este cliente quién lo estaba atendiendo?</em> Y el precio viejo del PDF que
            alguien mandó en marzo.
          </p>
        </Nota>
      </div>

      <style>{`
        .circ {
          display: grid; grid-template-columns: 1fr 316px; gap: 34px;
          margin: 40px 0 0; align-items: start;
        }
        .circ .pasos {
          list-style: none; margin: 0; padding: 0;
          border-top: 1px solid var(--linea-3);
        }
        .circ .paso {
          position: relative; display: grid; grid-template-columns: 60px 1fr;
          width: 100%; text-align: left; font: inherit; color: inherit;
          background: transparent; border: 0; border-bottom: 1px solid var(--linea-2);
          cursor: pointer; transition: background .25s; padding: 0; gap: 0;
        }
        .circ .paso:hover, .circ .paso.act { background: var(--sup-2); }
        .circ .paso .marca {
          position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
          background: var(--grad); display: block;
        }
        /* El carril: los nodos encadenados dibujan el recorrido y se
           encienden hasta el paso activo. */
        .circ .paso .carril {
          position: relative; display: flex; flex-direction: column;
          align-items: center; gap: 7px; padding: 19px 0 20px;
          border-right: 1px solid var(--linea-2);
        }
        .circ .paso .carril::before {
          content: ""; position: absolute; top: 0; bottom: 0; width: 1px;
          background: var(--linea-2);
        }
        .circ .pasos li:first-child .carril::before { top: 26px; }
        .circ .pasos li:last-child .carril::before { bottom: calc(100% - 26px); }
        .circ .nodo {
          position: relative; width: 9px; height: 9px; border-radius: 50%;
          border: 1px solid; transition: background .35s, border-color .35s;
        }
        .circ .np {
          position: relative; font-size: 11px; color: var(--tinta-3);
          font-variant-numeric: tabular-nums; font-weight: 400;
          background: var(--papel); padding: 0 3px;
        }
        .circ .paso.act .np { color: var(--tinta); }
        .circ .paso .cp { display: block; padding: 17px 4px 20px 20px; }
        .circ .fila { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
        .circ .paso .h3 {
          display: block; font-family: var(--font-sans); font-size: 16px;
          font-variation-settings: "wdth" 96, "wght" 620; letter-spacing: -.012em;
          line-height: 1.28;
        }
        .circ .paso .tx { display: block; margin-top: 5px; font-size: 13.5px; color: var(--tinta-2); max-width: 64ch; }
        .circ .quien, .circ .salto {
          font-family: var(--font-sans); font-variation-settings: "wdth" 74, "wght" 640;
          font-size: 10px; letter-spacing: .14em; text-transform: uppercase;
          padding: 3px 8px; border: 1px solid var(--linea); color: var(--tinta-2);
        }
        .circ .quien.bot { color: var(--verde); border-color: color-mix(in srgb, var(--verde) 40%, transparent); }
        .circ .quien.cli { color: var(--vino); border-color: color-mix(in srgb, var(--vino) 40%, transparent); }
        .circ .quien.eq  { color: var(--azul); border-color: color-mix(in srgb, var(--azul) 40%, transparent); }
        .circ .motor { font-size: 10.5px; color: var(--tinta-3); }
        .circ .salto { margin-left: auto; border-style: solid; white-space: nowrap; }
        .circ .salto.quieto {
          color: var(--tinta-3); border-style: dashed; border-color: var(--linea-3);
        }
        @media (max-width: 980px) {
          .circ { grid-template-columns: 1fr; gap: 26px; }
          .circ .paso { grid-template-columns: 46px 1fr; }
          .circ .paso .cp { padding-left: 15px; }
          .circ .salto { margin-left: 0; }
        }
      `}</style>
    </>
  )
}

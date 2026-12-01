import { Seccion, Tarjeta, Rejilla, Estrato } from '../componentes/Bloques.jsx'
import { COMPARACION } from '../data/circuito.js'

const ROLES = [
  ['Dirección', 'Ver el negocio sin preguntar',
   'Cuántos mayoristas entraron este mes, en qué etapa está cada uno, quién los atiende y cuánto vale lo que está por cerrarse. Una pantalla responde lo que hoy toca reconstruir preguntando por ahí.'],
  ['Marca y contenido', 'El catálogo se edita en un minuto',
   'Cambiar una referencia, subir una colección nueva o corregir un precio deja de ser rediseñar un PDF y volverlo a repartir. Se edita en una pantalla y queda publicado en el enlace de todos los clientes al instante. Las fotos entran cuando estén listas y ocupan el espacio ya reservado para ellas.'],
  ['Operación comercial', 'Nadie se queda sin respuesta',
   'El cliente llega con los datos hechos. El pedido llega escrito y sumado. El asesor dedica su tiempo a negociar y despachar, no a transcribir audios ni a perseguir tallas.'],
]

export default function Roles() {
  return (
    <>
      <Seccion n="07" rotulo="Qué cambia para cada rol"
               titulo={<>Tres personas, <em>tres beneficios distintos</em></>}>
        <p className="entrada">
          El sistema no le sirve igual a todos.
        </p>
        <p className="p">
          Separe qué gana cada quien. La adopción depende de que cada rol vea su propio beneficio
          la primera semana.
        </p>
      </Seccion>

      <Rejilla min={268}>
        {ROLES.map(([rol, titulo, texto], i) => (
          <Tarjeta key={rol} rol={rol} titulo={titulo}
                   idx={`${String(i + 1).padStart(2, '0')}/03`} i={i}>{texto}</Tarjeta>
        ))}
      </Rejilla>

      <Estrato i={4} className="tabla-caja escuadra">
        <div className="panel-t">
          <span className="eyebrow">Seis momentos de la semana</span>
          <span className="eyebrow" style={{ color: 'var(--tinta-3)' }}>antes · después</span>
        </div>
        <div className="rueda">
          <table>
            <thead>
              <tr><th>Momento</th><th>Hoy sin el sistema</th><th>Con el sistema</th></tr>
            </thead>
            <tbody>
              {COMPARACION.map(([m, antes, ahora], i) => (
                <tr key={m}>
                  <td>
                    <span className="cuenta">{String(i + 1).padStart(2, '0')}</span>
                    {m}
                  </td>
                  <td className="antes">{antes}</td>
                  <td className="ahora">{ahora}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Estrato>

      <style>{`
        .tabla-caja {
          margin: 38px 0 0; border: 1px solid var(--linea);
          background: var(--sup); box-shadow: var(--sombra);
        }
        .rueda { overflow-x: auto; padding: 4px 8px 8px; }
      `}</style>
    </>
  )
}

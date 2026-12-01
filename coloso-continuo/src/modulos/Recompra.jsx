import { Link } from 'react-router-dom'
import { useCK } from '../tienda.js'
import { ETAPAS } from '../datos.js'
import { plata } from '../util.jsx'
import { Cabecera, Entra, Vacio } from './piezas.jsx'
import Ico from '../Iconos.jsx'

export default function Recompra() {
  const { tiendas, pedido, recomprar } = useCK()
  const listo = pedido && pedido.estado === 'entregado'
  const hecho = pedido && pedido.estado === 'recompra'
  const recurrentes = tiendas.filter((t) => t.recurrente || t.etapa >= 5)

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Recompra" titulo="Retener pesa más que captar"
        bajada="La tienda recupera su compra anterior y vuelve a pedir sin explicar nada de nuevo." />

      <div className="rejilla dos">
        <Entra>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Tiendas con historia</h3>
            {recurrentes.length === 0 && <p className="menor">Ninguna tienda ha cerrado una compra en esta sesión.</p>}
            <table className="tabla">
              <thead><tr><th>Tienda</th><th>Ciudad</th><th>Etapa</th><th /></tr></thead>
              <tbody>
                {recurrentes.map((t) => (
                  <tr key={t.id}>
                    <td><b style={{ fontWeight: 550 }}>{t.tienda}</b></td>
                    <td className="menor">{t.ciudad}</td>
                    <td><span className="marbete">{ETAPAS[t.etapa]}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      {t.id === 'pp' && listo && (
                        <button className="boton chico" onClick={recomprar}>Solicitar recompra</button>
                      )}
                      {t.id === 'pp' && hecho && <span className="marbete bien">Solicitada</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Entra>

        <Entra retraso={0.08}>
          <section className="panel">
            {!pedido && <Vacio icono="ciclo" texto="La recompra aparece cuando un pedido llega a entregado."
              accion={<Link className="boton" to="/app/catalogo">Ir al catálogo<Ico n="flecha" s={16} /></Link>} />}
            {pedido && (
              <>
                <p className="rot">Compra anterior</p>
                <h3 style={{ margin: '14px 0 16px', fontSize: 19 }}>{pedido.codigo}</h3>
                <dl className="pares">
                  <div><dt>Referencia</dt><dd>{pedido.ref}</dd></div>
                  <div><dt>Unidades</dt><dd className="num">{pedido.unidades}</dd></div>
                  <div><dt>Valor</dt><dd className="num">{plata(pedido.total)}</dd></div>
                  <div><dt>Estado</dt><dd>{pedido.estado}</dd></div>
                </dl>
                <p className="menor" style={{ marginTop: 20 }}>
                  La solicitud de recompra no equivale a otra venta. Vuelve a revisión comercial
                  y se valida contra existencias y precios de hoy.
                </p>
              </>
            )}
          </section>
        </Entra>
      </div>
    </div></main>
  )
}

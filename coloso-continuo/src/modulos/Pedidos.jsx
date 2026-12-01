import { Link } from 'react-router-dom'
import { useCK } from '../tienda.js'
import { plata } from '../util.jsx'
import { Cabecera, Entra, Vacio } from './piezas.jsx'
import Ico from '../Iconos.jsx'

const ESTADOS = [
  ['enviado', 'Enviado', 'La tienda envió el pedido. El lead pasó a interesado solo.'],
  ['cotizado', 'Cotizado', 'La etapa se movió a cotización enviada y quedó fechada.'],
  ['confirmado', 'Confirmado', 'El lead pasó a pendiente de pago sin mover la tarjeta.'],
  ['pagado', 'Pagado', 'Una persona verificó el ingreso. Operaciones ya puede preparar.'],
  ['despachado', 'Despachado', 'Transportadora y guía quedaron en el pedido.'],
  ['entregado', 'Entregado', 'El historial queda listo para el siguiente contacto.'],
  ['recompra', 'Recompra solicitada', 'La nueva solicitud vuelve a revisión comercial.'],
]

export default function Pedidos() {
  const { pedido, cotizar, confirmar, verificarPago } = useCK()
  if (!pedido) {
    return (
      <main className="lienzo"><div className="ancho">
        <Cabecera rotulo="Pedidos" titulo="Todavía no hay un pedido en esta sesión" />
        <Entra><div className="panel"><Vacio texto="Arma una curva de tallas en el catálogo y envía el pedido. Aparece aquí con su código y su historia."
          accion={<Link className="boton" to="/app/catalogo">Ir al catálogo<Ico n="flecha" s={16} /></Link>} /></div></Entra>
      </div></main>
    )
  }

  const i = ESTADOS.findIndex(([k]) => k === pedido.estado)
  const lineas = Object.entries(pedido.cant).filter(([, v]) => v > 0)
    .map(([k, v]) => { const [color, talla] = k.split('|'); return { color, talla, v } })

  const siguiente =
    pedido.estado === 'enviado' ? ['Registrar la cotización', cotizar]
      : pedido.estado === 'cotizado' ? ['Confirmar el pedido aceptado', confirmar]
        : pedido.estado === 'confirmado' ? ['Verificar el pago', verificarPago]
          : null

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Pedidos" titulo={pedido.codigo} bajada={pedido.nombre}>
        <span className="marbete vivo">{ESTADOS[i][1]}</span>
      </Cabecera>

      <div className="rejilla dos">
        <Entra>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Detalle</h3>
            <table className="tabla">
              <thead><tr><th>Color</th><th>Talla</th><th style={{ textAlign: 'right' }}>Cantidad</th><th style={{ textAlign: 'right' }}>Valor</th></tr></thead>
              <tbody>
                {lineas.map((l) => (
                  <tr key={l.color + l.talla}>
                    <td>{l.color}</td>
                    <td className="num">{l.talla}</td>
                    <td className="num" style={{ textAlign: 'right' }}>{l.v}</td>
                    <td className="num" style={{ textAlign: 'right' }}>{plata(l.v * pedido.precio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="total-linea">
              <strong>{plata(pedido.total)}</strong>
              <span className="menor">{pedido.unidades} unidades · {plata(pedido.precio)} por unidad</span>
            </div>
            <p className="menor" style={{ marginTop: 18 }}>
              El pedido guarda una copia del precio del momento del envío. Cambiar el precio en el
              catálogo no altera este pedido.
            </p>
          </section>
        </Entra>

        <div className="pila">
          <Entra retraso={0.06}>
            <section className="panel">
              <h3 style={{ marginBottom: 18 }}>Historia del pedido</h3>
              <ul className="bitacora">
                {ESTADOS.map(([k, nombre, nota], j) => (
                  <li key={k} style={{ opacity: j <= i ? 1 : 0.34 }}>
                    <time>{j <= i ? <Ico n="visto" s={13} /> : String(j + 1).padStart(2, '0')}</time>
                    <div><b>{nombre}</b><br /><span>{nota}</span></div>
                  </li>
                ))}
              </ul>
            </section>
          </Entra>

          <Entra retraso={0.12}>
            <section className="panel">
              <p className="rot">Siguiente acción</p>
              {siguiente ? (
                <>
                  <h3 style={{ margin: '14px 0 10px', fontSize: 19 }}>{siguiente[0]}</h3>
                  {pedido.estado === 'confirmado' && (
                    <p className="menor" style={{ marginBottom: 18 }}>
                      Aquí manda la persona. Un mensaje del cliente no acredita el pago.
                    </p>
                  )}
                  <button className="boton" onClick={siguiente[1]}>{siguiente[0]}<Ico n="flecha" s={16} /></button>
                </>
              ) : (
                <>
                  <h3 style={{ margin: '14px 0 10px', fontSize: 19 }}>
                    {pedido.estado === 'pagado' ? 'Operaciones prepara el pedido' : 'El pedido siguió su curso'}
                  </h3>
                  <Link className="boton" to={pedido.estado === 'pagado' ? '/app/despachos' : '/app/recompra'}>
                    Ir a {pedido.estado === 'pagado' ? 'Despachos' : 'Recompra'}<Ico n="flecha" s={16} />
                  </Link>
                </>
              )}
            </section>
          </Entra>
        </div>
      </div>
    </div></main>
  )
}

import { Link } from 'react-router-dom'
import { useCK } from '../tienda.js'
import { ETAPAS } from '../datos.js'
import { plata, numero } from '../util.jsx'
import { Cabecera, Embudo, Entra } from './piezas.jsx'
import Ico from '../Iconos.jsx'

const SIGUIENTE = {
  0: ['Completa el perfil de la tienda', '/app/conversaciones', 'Conversaciones'],
  1: ['Comparte el catálogo y arma el pedido', '/app/catalogo', 'Catálogo'],
  2: ['Registra la cotización', '/app/pedidos', 'Pedidos'],
  3: ['Confirma el pedido aceptado', '/app/pedidos', 'Pedidos'],
  4: ['Verifica el pago', '/app/pedidos', 'Pedidos'],
  5: ['Prepara y despacha', '/app/despachos', 'Despachos'],
  6: ['Pide la recompra', '/app/recompra', 'Recompra'],
}

export default function Resumen() {
  const { tiendas, pedido, bitacora } = useCK()
  const pp = tiendas.find((t) => t.id === 'pp')
  const conteo = ETAPAS.map((_, i) => tiendas.filter((t) => t.etapa === i).length)
  const [texto, ruta, donde] = SIGUIENTE[pp.etapa] || SIGUIENTE[6]

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Espacio comercial" titulo="Cada pedido tiene un siguiente paso"
        bajada="Sesión de demostración. Todo lo que pasa aquí vive en este navegador." />

      <Entra>
        <div className="cifras">
          <div><strong>{pedido ? numero(pedido.unidades) : '0'}</strong><span>Unidades del pedido</span></div>
          <div><strong>{pedido ? plata(pedido.total) : plata(0)}</strong><span>Valor abierto</span></div>
          <div><strong>{tiendas.length}</strong><span>Tiendas en el tablero</span></div>
          <div><strong>{bitacora.length}</strong><span>Eventos fechados</span></div>
        </div>
      </Entra>

      <div className="rejilla dos" style={{ marginTop: 20 }}>
        <Entra retraso={0.06}>
          <section className="panel">
            <h3>Tu cartera comercial</h3>
            <p className="menor" style={{ marginTop: 6, marginBottom: 22 }}>
              Siete etapas de avance. Frío y perdido son salidas y no un paso adelante.
            </p>
            <Embudo etapa={pp.etapa} conteo={conteo} />
            <table className="tabla" style={{ marginTop: 26 }}>
              <thead><tr><th>Tienda</th><th>Ciudad</th><th>Asesora</th><th>Etapa</th></tr></thead>
              <tbody>
                {tiendas.map((t) => (
                  <tr key={t.id}>
                    <td><b style={{ fontWeight: 550 }}>{t.tienda}</b><br /><span className="menor">{t.persona}</span></td>
                    <td className="menor">{t.ciudad}</td>
                    <td className="menor">{t.asesora}</td>
                    <td><span className={`marbete ${t.etapa >= 5 ? 'bien' : t.id === 'pp' ? 'vivo' : ''}`}>{ETAPAS[t.etapa]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Entra>

        <div className="pila">
          <Entra retraso={0.12}>
            <section className="panel">
              <p className="rot">Siguiente acción</p>
              <h3 style={{ margin: '14px 0 10px', fontSize: 19, letterSpacing: '-.02em' }}>{texto}</h3>
              <p className="menor" style={{ marginBottom: 20 }}>{pp.tienda} · {pp.persona} · {pp.ciudad}</p>
              <Link className="boton" to={ruta}>Ir a {donde}<Ico n="flecha" s={16} /></Link>
            </section>
          </Entra>
          <Entra retraso={0.18}>
            <section className="panel">
              <h3 style={{ marginBottom: 16 }}>Bitácora</h3>
              {bitacora.length === 0 && <p className="menor">Todavía no hay movimientos en esta sesión.</p>}
              <ul className="bitacora">
                {bitacora.slice(0, 8).map((b, i) => (
                  <li key={i}><time>{b.hora}</time><div><b>{b.tienda}</b><br /><span>{b.que}</span></div></li>
                ))}
              </ul>
            </section>
          </Entra>
        </div>
      </div>
    </div></main>
  )
}

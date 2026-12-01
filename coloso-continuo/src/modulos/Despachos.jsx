import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCK } from '../tienda.js'
import { Cabecera, Entra, Vacio } from './piezas.jsx'
import Ico from '../Iconos.jsx'

const ORDEN = ['enviado', 'cotizado', 'confirmado', 'pagado', 'despachado', 'entregado', 'recompra']

export default function Despachos() {
  const { pedido, preparadas, marcarPrenda, despachar, entregar } = useCK()
  const [guia, setGuia] = useState('')
  const [empresa, setEmpresa] = useState('Interrapidísimo')

  if (!pedido || ORDEN.indexOf(pedido.estado) < 3) {
    return (
      <main className="lienzo"><div className="ancho">
        <Cabecera rotulo="Despachos" titulo="Nada por preparar todavía" />
        <Entra><div className="panel"><Vacio icono="camion"
          texto="Operaciones ve el pedido cuando el pago queda verificado. Esa validación la hace una persona y el sistema no la salta."
          accion={<Link className="boton" to="/app/pedidos">Ir a Pedidos<Ico n="flecha" s={16} /></Link>} /></div></Entra>
      </div></main>
    )
  }

  const lineas = Object.entries(pedido.cant).filter(([, v]) => v > 0)
  const completo = lineas.every(([k]) => preparadas.includes(k))
  const despachado = ORDEN.indexOf(pedido.estado) >= 4
  const entregado = ORDEN.indexOf(pedido.estado) >= 5

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Despachos" titulo={pedido.codigo}
        bajada={`${pedido.nombre} · ${pedido.unidades} unidades`}>
        <span className={`marbete ${entregado ? 'bien' : 'vivo'}`}>
          {entregado ? 'Entregado' : despachado ? 'En camino' : 'Por preparar'}
        </span>
      </Cabecera>

      <div className="rejilla dos">
        <Entra>
          <section className="panel">
            <h3>Lista de preparación</h3>
            <p className="menor" style={{ marginTop: 6, marginBottom: 18 }}>
              Marca cada línea después de verificar la prenda. La lista incompleta no deja despachar.
            </p>
            <ul className="bitacora">
              {lineas.map(([k, v]) => {
                const [color, talla] = k.split('|')
                const listo = preparadas.includes(k)
                return (
                  <li key={k} style={{ gridTemplateColumns: '32px 1fr auto', alignItems: 'center' }}>
                    <button onClick={() => !despachado && marcarPrenda(k)} aria-pressed={listo}
                      aria-label={`${color} talla ${talla}`}
                      style={{
                        width: 22, height: 22, borderRadius: 7, display: 'grid', placeItems: 'center',
                        border: '1px solid var(--canto)', color: listo ? '#fff' : 'transparent',
                        background: listo ? 'var(--marca-h)' : 'transparent',
                      }}><Ico n="visto" s={12} /></button>
                    <div><b>{color}</b> <span className="menor">talla {talla}</span></div>
                    <span className="num menor">{v} u</span>
                  </li>
                )
              })}
            </ul>
            <p className="menor" style={{ marginTop: 18 }}>
              {preparadas.length} de {lineas.length} líneas verificadas.
            </p>
          </section>
        </Entra>

        <Entra retraso={0.08}>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Envío</h3>
            <dl className="pares">
              <div><dt>Tienda</dt><dd>Pequeños Pasos</dd></div>
              <div><dt>Ciudad</dt><dd>Medellín</dd></div>
              <div><dt>Transportadora</dt><dd>
                <select value={empresa} onChange={(e) => setEmpresa(e.target.value)} disabled={despachado}
                  style={{ background: 'none', border: 0, textAlign: 'right', fontWeight: 550 }}>
                  <option>Interrapidísimo</option><option>Servientrega</option><option>Coordinadora</option>
                </select></dd></div>
              <div><dt>Guía</dt><dd>
                {despachado ? <span style={{ fontFamily: 'var(--mono)' }}>{pedido.guia}</span> : (
                  <input value={guia} onChange={(e) => setGuia(e.target.value)} placeholder="000000000"
                    aria-label="Número de guía"
                    style={{ width: 130, textAlign: 'right', background: 'none', border: 0, outline: 'none', fontFamily: 'var(--mono)' }} />
                )}</dd></div>
            </dl>

            <div style={{ display: 'grid', gap: 12, marginTop: 22 }}>
              {!despachado && (
                <button className="boton" disabled={!completo || guia.trim().length < 4}
                  onClick={() => despachar(guia.trim())}>Registrar el despacho<Ico n="flecha" s={16} /></button>
              )}
              {despachado && !entregado && (
                <button className="boton" onClick={entregar}>Confirmar la entrega<Ico n="flecha" s={16} /></button>
              )}
              {entregado && <Link className="boton" to="/app/recompra">Ir a Recompra<Ico n="flecha" s={16} /></Link>}
              {!completo && !despachado && <p className="menor">Completa la lista y escribe la guía para despachar.</p>}
            </div>
          </section>
        </Entra>
      </div>
    </div></main>
  )
}

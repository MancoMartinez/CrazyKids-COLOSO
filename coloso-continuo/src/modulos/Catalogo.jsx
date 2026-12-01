import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCK, precioDe } from '../tienda.js'
import { REFERENCIAS } from '../datos.js'
import { plata } from '../util.jsx'
import { Cabecera, Entra } from './piezas.jsx'
import Ico from '../Iconos.jsx'
import Prenda from '../Prenda.jsx'

const LINEAS = ['Todas', ...new Set(REFERENCIAS.map((r) => r.linea))]

export default function Catalogo() {
  const ir = useNavigate()
  const { precios, crearPedido, compartido } = useCK()
  const [linea, setLinea] = useState('Todas')
  const [ref, setRef] = useState(null)
  const [cant, setCant] = useState({})
  const detalle = useRef(null)

  const lista = useMemo(
    () => REFERENCIAS.filter((r) => linea === 'Todas' || r.linea === linea), [linea])
  const p = ref ? REFERENCIAS.find((r) => r.ref === ref) : null
  const precio = p ? precioDe(p, precios) : 0

  const porColor = (c) => (p ? p.tallas.reduce((s, t) => s + (cant[`${c}|${t}`] || 0), 0) : 0)
  const usados = p ? p.colores.filter((c) => porColor(c) > 0) : []
  const faltan = p ? usados.filter((c) => porColor(c) < p.curva) : []
  const unidades = usados.reduce((s, c) => s + porColor(c), 0)
  const listo = p && unidades > 0 && faltan.length === 0

  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Catálogo mayorista" titulo="El enlace lleva el nombre de la tienda"
        bajada="Precios vigentes y curva mínima validada. Sin contraseña y sin registro.">
        <span className="sello"><b />{compartido ? 'Enlace compartido' : 'Vista interna'}</span>
      </Cabecera>

      <Entra>
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {LINEAS.map((l) => (
            <button key={l} className={`boton chico ${l === linea ? '' : 'fantasma'}`} onClick={() => setLinea(l)}>{l}</button>
          ))}
        </div>
      </Entra>

      <Entra retraso={0.05}>
        <div className="vitrina">
          {lista.map((r) => (
            <button key={r.ref} className="pieza" aria-pressed={ref === r.ref}
              onClick={() => {
                setRef(r.ref); setCant({})
                requestAnimationFrame(() => detalle.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
              }}>
              <span className="foto"><Prenda tipo={r.tipo} /></span>
              <b>{r.nombre}</b>
              <span className="ref">{r.ref} · curva {r.curva}</span>
              <span className="precio">{plata(precioDe(r, precios))}</span>
              <span className="menor">{r.linea} · {r.genero}</span>
            </button>
          ))}
        </div>
      </Entra>

      {p && (
        <Entra retraso={0.05}>
          <section className="panel" ref={detalle} style={{ marginTop: 34 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: 19 }}>{p.nombre}</h3>
              <span className="ref menor" style={{ fontFamily: 'var(--mono)' }}>{p.ref}</span>
              <span className="marbete" style={{ marginLeft: 'auto' }}>Curva mínima {p.curva} por color</span>
            </div>
            <p className="menor" style={{ margin: '8px 0 22px' }}>
              {plata(precio)} mayorista · sugerido {plata(p.sugerido)} · {p.stock}
            </p>

            <div className="malla">
              <table>
                <thead><tr><th>Color</th>{p.tallas.map((t) => <th key={t}>{t}</th>)}<th>Total</th></tr></thead>
                <tbody>
                  {p.colores.map((c) => (
                    <tr key={c}>
                      <td>{c}</td>
                      {p.tallas.map((t) => (
                        <td key={t}>
                          <input type="number" min="0" placeholder="0" aria-label={`${c} talla ${t}`}
                            data-lleno={cant[`${c}|${t}`] ? 'si' : 'no'}
                            value={cant[`${c}|${t}`] ?? ''}
                            onChange={(e) => setCant((q) => ({ ...q, [`${c}|${t}`]: Math.max(0, parseInt(e.target.value, 10) || 0) }))} />
                        </td>
                      ))}
                      <td className="num menor">{porColor(c) || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {faltan.length > 0 && (
              <p className="aviso-curva"><Ico n="aviso" s={15} />
                {faltan.map((c) => `${c} necesita ${p.curva - porColor(c)} unidades más`).join('. ')}.
              </p>
            )}

            <div className="total-linea">
              <strong>{plata(unidades * precio)}</strong>
              <span className="menor">{unidades} unidades</span>
              <button className="boton" style={{ marginLeft: 'auto' }} disabled={!listo}
                onClick={() => { crearPedido(p.ref, cant); ir('/app/pedidos') }}>
                Enviar el pedido<Ico n="flecha" s={16} />
              </button>
            </div>
          </section>
        </Entra>
      )}
    </div></main>
  )
}

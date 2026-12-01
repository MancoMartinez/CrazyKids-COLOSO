import { useCK, precioDe } from '../tienda.js'
import { REFERENCIAS } from '../datos.js'
import { plata } from '../util.jsx'
import { Cabecera, Entra } from './piezas.jsx'

const ASESORAS = ['Ana María', 'Julián', 'Sin asignar']

export default function Equipo() {
  const { tiendas, reasignar, precios, editarPrecio } = useCK()
  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Equipo y catálogo" titulo="Quién atiende y cuánto cuesta"
        bajada="Cambiar un precio aquí no toca los pedidos ya enviados: cada pedido guarda su copia." />

      <div className="rejilla dos">
        <Entra>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Asignación</h3>
            <table className="tabla">
              <thead><tr><th>Tienda</th><th>Ciudad</th><th>Asesora</th></tr></thead>
              <tbody>
                {tiendas.map((t) => (
                  <tr key={t.id}>
                    <td><b style={{ fontWeight: 550 }}>{t.tienda}</b></td>
                    <td className="menor">{t.ciudad}</td>
                    <td>
                      <select value={t.asesora} onChange={(e) => reasignar(t.id, e.target.value)}
                        aria-label={`Asesora de ${t.tienda}`}
                        style={{ background: 'var(--vidrio)', border: '1px solid var(--canto-2)', borderRadius: 9, padding: '7px 10px' }}>
                        {ASESORAS.map((a) => <option key={a}>{a}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Entra>

        <Entra retraso={0.08}>
          <section className="panel">
            <h3 style={{ marginBottom: 18 }}>Precios mayoristas</h3>
            <table className="tabla">
              <thead><tr><th>Referencia</th><th style={{ textAlign: 'right' }}>Mayorista</th><th style={{ textAlign: 'right' }}>Sugerido</th></tr></thead>
              <tbody>
                {REFERENCIAS.map((r) => (
                  <tr key={r.ref}>
                    <td><b style={{ fontWeight: 550 }}>{r.ref}</b><br /><span className="menor">{r.nombre}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <input type="number" min="0" step="100" value={precioDe(r, precios)}
                        aria-label={`Precio de ${r.ref}`}
                        onChange={(e) => editarPrecio(r.ref, Math.max(0, parseInt(e.target.value, 10) || 0))}
                        style={{
                          width: 108, textAlign: 'right', background: 'var(--vidrio)', borderRadius: 9,
                          border: '1px solid var(--canto-2)', padding: '7px 10px', fontFamily: 'var(--mono)', fontSize: 13.5,
                        }} />
                    </td>
                    <td className="num menor" style={{ textAlign: 'right' }}>{plata(r.sugerido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </Entra>
      </div>
    </div></main>
  )
}

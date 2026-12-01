import { useCK } from '../tienda.js'
import { Cabecera, Entra } from './piezas.jsx'

const PIEZAS = [
  ['inventario', 'Reserva de existencias', 'Al confirmar un pedido, descontar las unidades del inventario y devolverlas si se cancela. Requiere acuerdo de alcance.'],
  ['contabilidad', 'Borrador contable', 'Al verificar el pago, crear un borrador de factura con las líneas del pedido. Requiere acuerdo de alcance.'],
]

export default function Integraciones() {
  const { integraciones, alternarIntegracion } = useCK()
  return (
    <main className="lienzo"><div className="ancho">
      <Cabecera rotulo="Integraciones" titulo="Lo que se puede conectar después"
        bajada="Estos interruptores simulan el efecto. No conectan un servicio real y no mueven inventario ni contabilidad." />
      <Entra>
        <section className="panel" style={{ maxWidth: 720 }}>
          {PIEZAS.map(([k, titulo, texto]) => (
            <div key={k} className="palanca">
              <div style={{ maxWidth: 480 }}>
                <b style={{ fontWeight: 550 }}>{titulo}</b>
                <p className="menor" style={{ marginTop: 5 }}>{texto}</p>
              </div>
              <button aria-pressed={integraciones[k]} aria-label={titulo} onClick={() => alternarIntegracion(k)} />
            </div>
          ))}
        </section>
      </Entra>
      <Entra retraso={0.1}>
        <p className="menor" style={{ marginTop: 24, maxWidth: 620 }}>
          El sistema en producción no toca inventario ni contabilidad hoy. Conectarlos es una
          decisión de alcance con su propio tiempo de implementación.
        </p>
      </Entra>
    </div></main>
  )
}

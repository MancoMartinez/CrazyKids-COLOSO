import { NOTAS, PIEZAS } from './datos.js'
import { Cabecera, Entra } from './modulos/piezas.jsx'

export default function Notas() {
  return (
    <main className="lienzo"><div className="ancho" style={{ maxWidth: 900 }}>
      <Cabecera rotulo="Las notas" titulo="De dónde sale cada dato"
        bajada="Nada de lo que se muestra aquí se inventó. Lo que Crazy Kids no ha entregado tampoco se rellena con un número plausible." />

      <Entra>
        <section className="panel">
          <table className="tabla">
            <tbody>
              {NOTAS.map(([que, donde]) => (
                <tr key={que}>
                  <td style={{ width: 210, fontWeight: 550 }}>{que}</td>
                  <td className="menor">{donde}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Entra>

      <Entra retraso={0.08}>
        <h2 className="titulo" style={{ margin: '46px 0 20px' }}>Lo que ya corre</h2>
        <div className="rejilla" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {PIEZAS.map(([nombre, texto]) => (
            <section key={nombre} className="panel">
              <h3>{nombre}</h3>
              <p className="menor" style={{ marginTop: 8 }}>{texto}</p>
            </section>
          ))}
        </div>
      </Entra>

      <Entra retraso={0.14}>
        <section className="panel" style={{ marginTop: 24 }}>
          <h3>Alcance de esta demostración</h3>
          <p className="menor" style={{ marginTop: 10, maxWidth: 640 }}>
            La aplicación corre entera en el navegador. No envía WhatsApp, no procesa pagos y no
            escribe en el CRM de producción. Sirve para ver, explicar y aprobar. Las funciones
            propuestas requieren acuerdo de alcance e implementación.
          </p>
        </section>
      </Entra>
    </div></main>
  )
}

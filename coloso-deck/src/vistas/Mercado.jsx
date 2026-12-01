import { Seccion, Nota } from '../componentes/Bloques.jsx'
import Cifra from '../componentes/Cifra.jsx'
import Cruce from '../componentes/Cruce.jsx'
import Fuente from '../componentes/Fuente.jsx'

export default function Mercado() {
  return (
    <>
      <Seccion n="02" rotulo="El mercado"
               titulo={<>La torta crece sin que nazcan <em>más clientes</em></>}>
        <p className="entrada">
          Colombia registró 433.678 nacimientos en 2025. La cifra más baja en diez años.
          <Fuente id={1} />
        </p>
        <p className="p">
          Cae 4,5% frente a 2024. En 2008 el país registraba más de 715.000, así que se perdieron
          cerca de 280.000 nacimientos anuales en diecisiete años. El mercado de ropa infantil no
          se encogió con ellos: cerró 2025 en USD 1.400 millones y proyecta crecer 2,70% anual
          hasta llegar a USD 1.830 millones en 2035.<Fuente id={2} /> El sistema moda colombiano
          completo movió $36,7 billones y proyecta 1,81% de crecimiento para 2026.<Fuente id={3} />
        </p>
      </Seccion>

      <Cruce />

      <div className="col">
        <Nota rotulo="Lea el cruce">
          <p className="p">
            Menos niños y más plata. La conclusión es una sola:{' '}
            <strong>el crecimiento ya no llega solo</strong>. Sale del bolsillo de familias que
            gastan más por hijo, y sale de la participación que unas marcas le quitan a otras.
          </p>
          <p className="p">
            Para un mayorista eso tiene consecuencia operativa directa. Cada tienda que ya le
            compra a Crazy Kids vale más hoy que hace cinco años, porque hay menos tiendas nuevas
            por conquistar. Defender la cartera ya no es mantenimiento. Es la estrategia.
          </p>
        </Nota>

        <p className="p">
          Diciembre concentra 11,2% de las ventas anuales del sistema moda.<Fuente id={3} /> Una
          semana mal atendida en noviembre cuesta más que un trimestre entero de febrero. Ahí
          pierde plata un mayorista sin darse cuenta. No porque el cliente se fuera a la
          competencia. Porque nadie le devolvió el mensaje a tiempo.
        </p>
      </div>

      <div className="cifras">
        <Cifra valor={433678} alto={1} i={0} baja
               texto="Nacimientos en Colombia durante 2025. El nivel más bajo de la década" />
        <Cifra valor={4.5} decimales={1} prefijo="−" sufijo="%" alto={.66} i={1} baja
               texto="Caída de la natalidad frente a 2024. La fecundidad pasó de 32 a 30,9" />
        <Cifra valor={1.4} decimales={2} prefijo="USD " sufijo=" mm" alto={.33} i={2}
               texto="Tamaño del mercado colombiano de ropa infantil en 2025" />
        <Cifra valor={36.7} decimales={1} prefijo="$" sufijo=" billones" alto={0} i={3}
               texto="Gasto en confección, textil, calzado y bisutería en Colombia, 2025" />
      </div>
    </>
  )
}

import { Seccion, Nota } from '../componentes/Bloques.jsx'
import Fuente from '../componentes/Fuente.jsx'

export default function Pdf() {
  return (
    <Seccion n="04" rotulo="El problema del PDF"
             titulo={<>Mandar un catálogo en PDF le pasa <em>el trabajo al cliente</em></>}>
      <p className="entrada">
        La dueña de una tienda abre el enlace, anota referencias en una libreta y calcula tallas
        de memoria. Ahí nacen los errores.
      </p>
      <p className="p">
        Devuelve un mensaje de voz de tres minutos con el pedido. Alguien en Crazy Kids lo escucha
        dos veces y lo pasa a una hoja. El sector ya midió el costo de ese circuito: un PDF no se
        actualiza, muestra precios viejos y referencias agotadas, y produce pedidos que hay que
        corregir, correos de aclaración y limpieza manual antes de despachar.<Fuente id={6} />
      </p>
      <p className="p">
        El 73% de los compradores mayoristas prefiere comprar en línea.<Fuente id={6} /> La marca
        STANCE reportó ahorros superiores a USD 170.000 al año tras migrar sus catálogos a
        digital.<Fuente id={6} />
      </p>

      <Nota rotulo="Lo que cuesta resolverlo afuera">
        <p className="p">
          Las marcas internacionales solucionaron esto hace una década con plataformas como
          NuORDER y JOOR. NuORDER arranca cerca de <strong>USD 7.000 al año</strong> y su costo
          total a tres años va de USD 75.000 a USD 300.000 según el tamaño del equipo.
          <Fuente id={7} /> Cobran por usuario y exigen contrato anual.
        </p>
        <p className="p">
          Ninguna pyme colombiana paga eso. Crazy Kids obtiene la misma mecánica de pedido con un
          pago único y sin licencias por usuario.
        </p>
      </Nota>
    </Seccion>
  )
}

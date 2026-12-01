import { Seccion } from '../componentes/Bloques.jsx'
import Cifra from '../componentes/Cifra.jsx'
import Fuente from '../componentes/Fuente.jsx'

export default function Canal() {
  return (
    <>
      <Seccion n="03" rotulo="El canal"
               titulo={<>WhatsApp no es un <em>canal alterno</em> en Colombia</>}>
        <p className="entrada">
          Entre 92% y 94% de los colombianos conectados a internet usan WhatsApp cada mes.
          <Fuente id={4} />
        </p>
        <p className="p">
          Meta reporta que las transacciones cerradas dentro de una conversación de WhatsApp
          crecieron 85% en Latinoamérica durante 2025.<Fuente id={4} /> El comercio electrónico
          colombiano cerró el año en $145,4 billones, con 684,6 millones de transacciones, y el
          número de operaciones subió 19,9%.<Fuente id={5} /> La gente compra más veces, en
          tickets más pequeños, y espera respuesta inmediata.
        </p>
        <p className="p">
          Un dato ordena la decisión:{' '}
          <strong>58% de las empresas que ya usan WhatsApp Business API lo tienen conectado a un
          CRM.</strong><Fuente id={4} /> Crazy Kids está dentro de ese 58%. La mayoría de su
          competencia todavía atiende desde un celular con la app gratuita, sin registro, sin
          historial y sin forma de saber quién quedó sin respuesta.
        </p>
      </Seccion>

      <div className="cifras">
        <Cifra valor={94} sufijo="%" alto={1} i={0}
               texto="Penetración de WhatsApp entre internautas colombianos de 16 a 64 años" />
        <Cifra valor={85} prefijo="+" sufijo="%" alto={.66} i={1}
               texto="Crecimiento de transacciones dentro de conversaciones de WhatsApp en Latinoamérica, 2025" />
        <Cifra valor={72} sufijo="% vs 35%" alto={.33} i={2}
               texto="Formularios completados dentro de WhatsApp frente a formularios web" />
        <Cifra valor={145.4} decimales={1} prefijo="$" sufijo=" bill." alto={0} i={3}
               texto="Comercio electrónico en Colombia durante 2025, con alza de 11,1%" />
      </div>
    </>
  )
}

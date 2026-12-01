import { Seccion } from '../componentes/Bloques.jsx'
import Cifra from '../componentes/Cifra.jsx'

export default function Partida() {
  return (
    <>
      <Seccion n="01" rotulo="Punto de partida"
               titulo={<>Crazy Kids ya opera con un <em>sistema propio</em></>}>
        <p className="entrada">
          El número de WhatsApp responde solo, a cualquier hora. Nadie transcribe nada a mano.
        </p>
        <p className="p">
          Cada persona que escribe queda registrada con nombre, ciudad, si compró antes y qué tan
          pronto necesita el pedido. El equipo la ve aparecer en un tablero. Eso funciona hoy, en
          un servidor propio, con el número verificado de Crazy Kids, y guarda cada conversación
          como registro comercial en lugar de dejarla morir en un chat.
        </p>
        <p className="p">
          Siete etapas describen el recorrido de un mayorista desde que saluda hasta que repite
          compra. Dos columnas más recogen a quien se enfría o se pierde. Este documento explica
          qué se le agregó encima y por qué esa adición pesa más de lo que parece.
        </p>
      </Seccion>

      <div className="cifras">
        <Cifra valor={9} alto={1} i={0}
               texto="Columnas en el tablero. Siete son el embudo y dos son salidas: en pausa y perdido" />
        <Cifra valor={24} sufijo="/7" alto={.66} i={1}
               texto="Atención automática. El bot no deja a nadie sin respuesta de madrugada" />
        <Cifra valor={164} alto={.33} i={2}
               texto="Pruebas automáticas que corren antes de cada actualización" />
        <Cifra valor={0} alto={0} i={3}
               texto="Digitación manual. El dato entra una vez y viaja solo" />
      </div>
    </>
  )
}

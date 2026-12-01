import { Seccion, Tarjeta, Rejilla, Estrato } from '../componentes/Bloques.jsx'

const PIEZAS = [
  ['El bot de WhatsApp', 'Entrada',
   'Contesta al instante, pregunta lo mínimo con botones y separa al mayorista del comprador por unidad. Al terminar avisa al asesor con los datos ya organizados.'],
  ['El tablero comercial', 'Memoria',
   'Un tablero por etapas donde cada tarjeta es un cliente. Se arrastra de una columna a otra. Si un asesor mueve una tarjeta, los demás la ven moverse sin recargar.'],
  ['El catálogo comprable', 'Pedido',
   'Reemplaza el PDF. El cliente abre un enlace con su nombre, ve las referencias con tallas y colores, y arma el pedido en una cuadrícula. La curva mínima se valida sola.'],
  ['El aviso al equipo', 'Salida',
   'Cuando alguien termina un pedido, el asesor recibe un WhatsApp con el resumen y el enlace para escribirle. Sin abrir el computador.'],
]

export default function Sistema() {
  return (
    <>
      <Seccion n="05" rotulo="Lo construido"
               titulo={<>Cuatro piezas que <em>se hablan entre sí</em></>}>
        <p className="entrada">
          La palabra que importa aquí es <strong>conectado</strong>.
        </p>
        <p className="p">
          Cada pieza por separado ya existe en el mercado. El valor está en que el dato entra una
          vez por WhatsApp y aparece solo en las otras tres, sin que nadie lo copie.
        </p>
      </Seccion>

      <Rejilla>
        {PIEZAS.map(([titulo, funcion, texto], i) => (
          <Tarjeta key={titulo} rol={funcion} titulo={titulo}
                   idx={`${String(i + 1).padStart(2, '0')}/04`} i={i}>{texto}</Tarjeta>
        ))}
      </Rejilla>

      <Estrato i={5} className="col">
        <p className="p">
          El catálogo carga hoy 28 referencias de muestra para que el circuito se pueda ver
          funcionando. Falta reemplazarlas por el maestro real de Crazy Kids. Ese trabajo se hace
          desde una pantalla de administración, sin programar nada.
        </p>
      </Estrato>
    </>
  )
}

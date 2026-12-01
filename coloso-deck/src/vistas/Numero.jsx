import { Seccion, Nota } from '../componentes/Bloques.jsx'
import Calculadora from '../componentes/Calculadora.jsx'
import Fuente from '../componentes/Fuente.jsx'

export default function Numero() {
  return (
    <>
      <Seccion n="08" rotulo="El número"
               titulo={<>Calcule el retorno con <em>sus cifras</em>, no con las mías</>}>
        <p className="entrada">
          No tengo los datos reales de operación de Crazy Kids. Escriba abajo sus números.
        </p>
        <p className="p">
          Fabricar un retorno con cifras inventadas sería el peor argumento posible en esta
          reunión. El cálculo se rehace en pantalla mientras usted mueve los campos. El único
          supuesto es la mejora en cierre, y usted la mueve. Sirve de referencia un dato medido
          por Meta: los formularios dentro de WhatsApp se completan en 72% de los casos, frente a
          35% de los formularios web tradicionales.<Fuente id={4} /> Menos fricción, más
          formularios terminados. Cuánto sube en Crazy Kids lo dirá el primer trimestre de uso.
        </p>
      </Seccion>

      <Calculadora />

      <div className="col">
        <Nota rotulo="Cómo leer esta tabla">
          <p className="p">
            Los tres primeros campos son hechos que solo Crazy Kids conoce. El cuarto es supuesto
            y está marcado como tal. Si el supuesto le parece alto, bájelo. El punto del ejercicio
            no es defender un porcentaje. Es mostrar cuánto vale un punto de cierre cuando el
            ticket mayorista es grande.
          </p>
          <p className="p mono" style={{ fontSize: 11.5 }}>
            Las cifras que escriba quedan guardadas en este navegador. Si la reunión se corta y
            vuelve a abrir, siguen ahí.
          </p>
        </Nota>
      </div>
    </>
  )
}

# Continuo

Propuesta de rediseño para la demo interactiva de Crazy Kids.
Escrita el 9 de septiembre de 2026 sobre `crazykids-astra` sin modificar un solo archivo de esa carpeta.

---

## 1. Lo que construyó Codex

### 1.1 Inventario verificado

La carpeta es `/Users/MancoMenStudio/Desktop/CrazyKids/crazykids-astra`. Corre en el puerto 5274. La presentación original en `crazykids-deck` quedó intacta.

| Medida | Valor |
|---|---|
| Código propio | 285 KB, 2.492 líneas fuera de `src/original` |
| Archivo mayor | `src/styles.css` con 78 KB |
| Componente mayor | `src/Demo.jsx` con 40 KB en 128 líneas |
| Línea más larga | 4.811 caracteres, en `Demo.jsx` |
| Superficies de render | 3: WebGL en `Scene.jsx`, WebGL en `FlowVisual.jsx`, canvas 2D en `ParticleTransition.jsx` |
| Dependencias nuevas | `lucide-react`, cinco familias de `@fontsource`, `@playwright/test` |
| Pruebas | 5 archivos, `node --test` más tres guiones de navegador |
| Capturas | 46 PNG en `test-results/` |

La aplicación tiene dos mitades bajo un mismo `HashRouter`.

**`/propuesta/*`** recupera el deck. Diez capas: inicio, base, sistema, circuito, equipo, mercado, ruta, impacto, decisión, fuentes. Conserva el shader de partículas, la geometría medida del logo y el núcleo lateral. Esta mitad funciona. La portada con el estallido del logo sobre fondo hueso es la mejor pantalla del proyecto.

**`/demo/*`** es el espacio de trabajo de la asesora. Nueve módulos: resumen, conversaciones, catálogo, pedidos, despachos, recompra, equipo y catálogo, integraciones, resultados. Más `flow`, la explicación animada. Todo el estado vive en `src/model.js` con un reductor y persistencia en el navegador. El caso es Valentina, de la tienda Pequeños Pasos en Medellín.

### 1.2 El método

Codex corrió el flujo de **impeccable** de pbakaus. Quedó el rastro completo en `.impeccable/`.

- `PRODUCT.md` con plataforma, usuarios, propósito, restricciones y principios.
- `decision.json` con nueve direcciones candidatas y sus veredictos. Usted eligió «Recorrido visible» con semilla `9f53cbb4`.
- `recorrido-brief.md` con el contrato de dirección: blanco óptico, plata frío, tinta azul oscura, controles iris, controles de 44 px.
- `build/state.json` con el registro fase por fase.

### 1.3 Dónde se detuvo

El registro de impeccable dice esto y no otra cosa:

```
comps       skipped
spec        closed    3 intentos
plates      closed
hero        closed    7 intentos   83% match
sections    closed
motion      closed
responsive  open      0 intentos
review      pending
finish      null
```

No existe `DESIGN.md`. El propio contrato lo exigía: *«this build ends with the finish review, the verdict, DESIGN.md»*. La corrida quedó abierta en la fase responsive y nunca llegó a revisión.

La compuerta del hero pasó con 83 %. El detalle de esa compuerta importa más que el número: **15 de 20 regiones quedaron marcadas como `drift`**. Y la peor de todas, con 48 %, se llama `flow-player`.

`flow-player` es el motion graphic.

La herramienta que Codex usó para juzgar su propio trabajo ya había señalado ese componente como el más alejado del diseño aprobado. La corrida se detuvo antes de corregirlo.

---

## 2. Diagnóstico

### 2.1 El motion graphic

Usted describió lo que ve: dos cubos con partículas simples entre sí. La descripción es exacta y el código la confirma.

`FlowVisual.jsx` monta dos `RoundedBox` de three.js, uno blanco a la izquierda y uno morado a la derecha, con 540 partículas viajando entre ellos en línea recta. Cada cubo lleva una textura dibujada en un canvas de 256 px.

Tres defectos concretos:

**Las texturas se borran solas.** En los tipos 0 y 1 el código dibuja el ícono con `stroke`, y después llama `g.clearRect(0,0,256,256)` antes de escribir el texto. El ícono desaparece. Queda un rótulo de 23 px que en pantalla mide menos de doce píxeles y nadie alcanza a leer.

**Cinco dibujos para diez etapas.** El arreglo es `types = [0,0,1,1,1,2,3,3,3,4]`. El cubo izquierdo toma `types[fase-1]` y el derecho `types[fase]`. En las etapas 1, 3, 4, 7 y 8 los dos índices coinciden. La mitad del recorrido muestra dos cubos idénticos, uno blanco y uno morado, con partículas entre ellos. La captura de la etapa 08 «Comparte el despacho» lo muestra: ventana blanca, ventana morada, misma ventana.

**El objeto ocupa el 8 % del escenario.** El escenario mide cerca de 900 por 380 píxeles. La figura ocupa unos 300 por 90, descentrada hacia arriba. El resto es vacío sin función.

Setenta segundos de reproducción sobre cinco dibujos ilegibles. Ahí está la falta de valor.

**Además: el archivo entregable no contiene el motion graphic.** `dist-single/index.html` se construyó a las 17:47. `FlowExperience.jsx` se escribió después de las 23:00. Abrí el archivo único en `#/demo/flow` y la aplicación cayó al resumen. El entregable que se le pasa al cliente no tiene la pieza.

### 2.2 La interfaz

La dirección aprobada pedía blanco óptico y profundidad contenida. Lo construido es un CRM morado.

El propio README de impeccable nombra los delatores de una interfaz generada sin criterio: *«Inter for everything, purple-to-blue gradients, cards nested in cards»*. La pantalla actual tiene dos de los tres.

- Morado `#4D3ADD` en la marca, en el riel, en cada botón primario, en cada estado activo, en cada número de etapa, en cada barra de progreso. El acento perdió toda capacidad de señalar.
- Tarjetas dentro de tarjetas. El panel del recorrido es una tarjeta con borde. Dentro va una tarjeta de conversación con borde. Dentro va una burbuja con borde. Cada separación se resuelve con una línea de 1 px.
- Un ícono de `lucide-react` junto a casi cada rótulo. Doce en el riel, uno por campo de la ficha, uno por control del reproductor.
- Tres columnas fijas. Riel, contenido, panel derecho. La estructura que reconoce cualquiera que haya abierto un CRM.

La mitad `/propuesta` no sufre esto. Ahí la tipografía respira, el fondo es hueso plano y el estallido del logo tiene sitio. Las dos mitades no se parecen.

### 2.3 El código

Tres superficies de render simultáneas. Dos contextos WebGL más un canvas 2D. Cada uno con su propio bucle, su propio `IntersectionObserver` y su propio manejador de contexto perdido.

Líneas de 4.811 caracteres. Un componente de 40 KB con doce funciones dentro. Un CSS de 78 KB. Editar esto cuesta más que reescribirlo.

---

## 3. Continuo

Nombre de la dirección: **Continuo**. Es la tesis, la pieza animada y la promesa comercial en una palabra. El titular de la portada ya la dice: «Dale continuidad a cada venta».

### 3.1 Las cinco reglas

1. **Una idea por pantalla.** El bloque de contenido nunca pasa de 980 px de ancho. La prosa nunca pasa de 640 px.
2. **La separación se hace con espacio.** Prohibido el borde de 1 px como recurso de agrupación. Un bloque se distingue por aire o por un salto tonal del 3 %.
3. **El acento aparece una vez por pantalla.** El degradado de marca vive en el logo y en la pieza animada. En ningún control.
4. **Un solo objeto en escena.** Nunca dos figuras con una flecha entre ellas.
5. **El movimiento no adorna.** Cada transición traslada o revela. Nada rebota, nada escala, nada se desenfoca.

### 3.2 Lienzo

| Rol | Claro | Oscuro |
|---|---|---|
| Fondo | `#FCFCFD` | `#0A0A0C` |
| Superficie elevada | `#FFFFFF` | `#141418` |
| Tinta | `#101014` | `#F5F5F7` |
| Tinta secundaria | `#6E6E76` | `#96969E` |
| Filete | `rgb(16 16 20 / .07)` | `rgb(245 245 247 / .09)` |
| Acento | `#5B3BE8` | `#7C5BFF` |

El fondo es plano. Sin degradado, sin ruido, sin halo. El halo actual de `stellar-glow` sale de la mitad `/demo` y se queda solo en la portada.

Filete a 7 % de opacidad, y solamente como separador horizontal de filas de datos. Nunca rodeando una caja.

### 3.3 Tipografía

```css
--sans: -apple-system, BlinkMacSystemFont, 'Geist Variable', system-ui, sans-serif;
--mono: 'DM Mono', ui-monospace, monospace;
```

`-apple-system` va primero a propósito. La reunión ocurre en un Mac. En ese Mac la interfaz se compone en San Francisco real, con su óptica y su interletraje. Fuera de Apple entra Geist, un grotesco de interfaz con licencia OFL. Inter queda descartada por la regla 12 de impeccable.

Retire Fraunces, Instrument Serif, Manrope y Archivo de la mitad `/demo`. Fraunces se queda en `/propuesta`, donde ya funciona.

| Uso | Tamaño y línea | Peso | Interletraje |
|---|---|---|---|
| Titular de escena | 76 / 1.05 | 600 | `-0.03em` |
| Título de sección | 44 / 1.10 | 600 | `-0.025em` |
| Bajada | 26 / 1.30 | 400 | `-0.01em` |
| Cuerpo | 17 / 1.50 | 400 | 0 |
| Rótulo en versales | 12 / 1.20 | 500 | `+0.06em` |
| Cifra | DM Mono 15 | 400 | 0 |

Cuerpo a 17 px. Ese es el tamaño con el que Apple compone texto de producto y resuelve la lectura a un metro de distancia en una sala.

### 3.4 Espacio

Ritmo vertical de 8. Padding de sección: 120 px en escritorio, 64 px en móvil. Columna de contenido 980 px. Sangrado completo reservado al escenario de la pieza animada.

### 3.5 Controles

Botón primario: píldora completa, altura 44 px, relleno de tinta sólida, rótulo de 17 px en peso 500. Tinta negra, no morada. Un CRM morado se parece a cualquier CRM. Un botón negro sobre blanco no se parece a nada.

Botón secundario: texto más chevrón, sin caja.

Hover: opacidad a 0.72 en 150 ms. Sin elevación, sin sombra, sin escala.

Íconos: solo en los destinos del riel. Retire los demás. La ficha del cliente pierde cuatro íconos y gana alineación.

### 3.6 Movimiento

Una curva para todo: `cubic-bezier(.32,.72,0,1)`, 600 ms.

Entrada de bloque: opacidad 0 a 1, `translateY` de 24 a 0. Escalonado de 60 ms. Disparo con `IntersectionObserver` al 15 %, una sola vez.

Retire el `filter: blur(8px)` del cambio de ruta. Ese desenfoque es la firma visual de una demo de framer-motion.

Con movimiento reducido activo todo llega instantáneo y la pieza animada se convierte en un paso a paso con botones.

---

## 4. La pieza animada: «Un solo objeto»

### 4.1 La idea

El brief que usted aprobó ya la contenía. Dice, textualmente: *«Firma: un documento conserva identidad al transformarse entre contacto, pedido y entrega»*. La idea era correcta. La ejecución la convirtió en dos cubos.

Vuelva a la idea y llévela al extremo.

**En pantalla hay una sola figura. Nunca dos.** Las mismas partículas recorren las diez etapas y se recomponen en cada una. No nacen partículas nuevas. No muere ninguna. El objeto que entra por el mensaje de WhatsApp es el mismo objeto que sale por la recompra.

Esa restricción es el argumento comercial. El sistema no pierde el contexto entre etapas. La animación lo demuestra en vez de narrarlo.

Al abrir la escena, una línea de 12 px bajo el objeto:

> Las mismas 14.000 partículas. Diez formas. Nada se pierde.

Esa línea convierte una técnica en un mensaje.

### 4.2 El escenario

```
┌──────────────────────────────────────────────────┐
│                                                  │
│                                                  │
│                     ◍                            │  78 vh
│                  el objeto                       │
│                    ────                          │  sombra de contacto
│                                                  │
│              Confirma la compra                  │  44 px
│     La tienda acepta. El pedido queda en firme.  │  17 px
│                                                  │
│  05 / 10   ●●●●●○○○○○                    0:35    │
└──────────────────────────────────────────────────┘
```

Suelo continuo: rampa vertical del fondo de página a un 4 % más oscuro abajo. Una elipse de sombra difusa bajo el objeto. Nada más. Es el fondo con el que Apple fotografía producto y funciona porque no compite.

El panel lateral «Qué cambia en la operación» sale de la escena. Los diez controles y responsables se agrupan al final, en una tabla de especificaciones sin cajas, con filete al 7 %. Diez filas: etapa, responsable, qué valida, qué queda registrado. Se lee de una vez y se compara. Repetido diez veces junto al objeto solo compite con él.

### 4.3 El motor

El scroll manda. Escenario en `position: sticky` sobre una pista de 10 × 100vh. El progreso `p` de la pista mapea a `latido = p * 10`. La parte entera elige la forma. La parte fraccionaria alimenta `uMezcla` del shader.

Ese es el mecanismo de las páginas de producto de Apple. El usuario no mira un video. Conduce el objeto con el dedo.

Sin scroll disponible, o con el botón de reproducir, un temporizador avanza `p` a 7 segundos por latido. Los mismos diez capítulos siguen siendo saltables.

### 4.4 Los diez latidos

Cada forma es un generador de nube de puntos en `formas.js`. Cada uno cabe en unas quince líneas porque muestrea puntos sobre un trazo 2D con dispersión leve en z, la misma técnica que ya usa `formaLogo`.

| # | Etapa | Forma | Línea en pantalla |
|---|---|---|---|
| 01 | Contacto | `burbuja` rectángulo redondeado con cola | Una tienda escribe. El bot pregunta. |
| 02 | Catálogo | `rejilla` malla de 5 por 4 | El enlace lleva su nombre y el precio de hoy. |
| 03 | Pedido | `curva` la misma malla con columnas de distinta altura | La tienda reparte cantidades por talla. |
| 04 | Cotización | `hoja` documento con tres reglas y una regla gruesa | La asesora revisa y registra la cotización. |
| 05 | Aceptación | `visto` un trazo de confirmación | La tienda acepta. El pedido queda en firme. |
| 06 | Pago | `anillo` círculo cerrado | Una persona verifica el ingreso. |
| 07 | Preparación | `pila` tres barras apiladas | Operaciones marca cada prenda. |
| 08 | Despacho | `ruta` arco con punta | Transportadora y guía quedan en el pedido. |
| 09 | Entrega | `medio-rayo` los quince rayos al 50 % | El historial queda listo para la próxima. |
| 10 | Recompra | `logo` el estallido completo de Crazy Kids | La tienda vuelve. El circuito cierra. |

El latido 10 es el pago de la pieza. El hilo que empezó como una burbuja de WhatsApp termina siendo la marca. El circuito comercial completo dibuja el logo.

Ninguna forma se repite. Compárelo con las cinco texturas actuales.

### 4.5 El color

Cada partícula toma su color de la altura que ocupa dentro de la forma, con `colorEn(h)`, la función que ya existe en `marca.js`.

Encima va un desplazamiento global: el tono dominante de la nube viaja de `#3939FF` en el latido 01 a `#FB79BE` en el latido 10.

Avanzar en el embudo es bajar por el degradado de la marca. La regla ya está escrita en el README del deck. Aquí se vuelve visible durante setenta segundos.

### 4.6 Lo que se reutiliza

| Pieza | Origen | Cambio |
|---|---|---|
| Shader de puntos | `src/original/escena/Estallido.jsx` | Ninguno |
| Interpolación entre formas | `Estallido.jsx` | Ninguno |
| Geometría del logo | `src/original/data/marca.js` | Ninguno |
| Gradiente y `colorEn` | `marca.js` | Ninguno |
| Generadores de forma | `src/original/escena/formas.js` | Diez funciones nuevas |
| Escenario y cámara | `Scene.jsx` | Un `hook` de progreso por scroll |

Se retiran `FlowVisual.jsx` completo, `ParticleTransition.jsx` y el segundo contexto WebGL. Las tres superficies de render pasan a una.

### 4.7 Trampas ya conocidas

Estas ya costaron trabajo una vez. Respételas.

- `uniforms` va en una referencia estable. Pasarlo como objeto literal hace que r3f lo reemplace en cada render y `AdaptiveDpr` provoca varios. Cada reemplazo devuelve la mezcla a cero.
- `smoothstep` exige `edge0 < edge1`. Invertirlos es comportamiento indefinido y el driver Metal devuelve cero.
- El buffer de destino inicial se construye con la forma del latido de montaje. El efecto de cambio se salta el trabajo cuando la forma no cambia, y al montar nunca cambia.
- Composición aditiva en tema oscuro. Composición normal en tema claro. Codex ya descubrió que sobre hueso la suma aditiva quema a blanco.
- `frameloop` en `demand` cuando el escenario sale de vista.
- Verificación con Chrome real y esperas reales. Chrome sin cabeza con `--virtual-time-budget` no avanza el `requestAnimationFrame`.

### 4.8 Respaldo

Si se pierde el contexto WebGL, las diez formas se sirven como trazos SVG en línea que se cruzan con opacidad. Mismo dibujo, sin GPU.

El respaldo actual muestra un ícono de mensaje, la palabra «Contacto → Pedido → Entrega» y un ícono de bolsa. Eso no es un respaldo. Es un aviso de falla.

---

## 5. Las superficies

### 5.1 Portada de la propuesta

Se conserva. Es la pantalla que ya funciona. Ajuste el titular a 76 px y quite el círculo decorativo del fondo.

### 5.2 Conversaciones

```
┌────┬──────────────────────────────────────────┬───────────────┐
│    │  Valentina                               │  Pequeños     │
│ ◯  │  Pequeños Pasos · Medellín               │  Pasos        │
│ ◯  │                                          │               │
│ ◯  │  ─────────────────────────────────────   │  Medellín     │
│ ◯  │                                          │  Mayorista    │
│    │      Hola, quiero conocer el catálogo    │  Por completar│
│    │                                          │               │
│    │  Completemos los datos de tu tienda.     │  ▮ Completar  │
│    │                                          │    el perfil  │
│    │  ┌────────────────────────────────────┐  │               │
│    │  │ Escribe un mensaje                 │  │               │
└────┴──────────────────────────────────────────┴───────────────┘
```

Riel de 72 px, solo íconos, rótulo al pasar el puntero. Sin tarjeta alrededor del chat. Sin tarjeta alrededor de la ficha. La ficha es una lista de pares con filete al 7 % entre filas, sin caja, sin ícono por campo.

El recorrido de cinco etapas sale de la cabecera y baja a una línea de 2 px bajo el nombre del cliente. Ocupa 2 px en vez de 132.

Las burbujas pierden el borde. Recibido en `#F2F2F5`. Enviado en tinta al 92 % con texto claro. Sin morado.

### 5.3 Catálogo y pedidos

Cuadrícula de tallas sin líneas. Columnas separadas por 24 px de aire. La celda con cantidad se marca con peso tipográfico, no con fondo de color.

El aviso de curva mínima aparece bajo la fila, en tinta secundaria, con la cifra exacta que falta.

### 5.4 Resultados

Cifras grandes en DM Mono a 56 px, sin caja, separadas por 80 px. Bajo cada una, el rótulo en versales a 12 px. Sin tarjeta, sin borde, sin ícono.

### 5.5 Cierre

La tabla de especificaciones de las diez etapas. El bloque que hoy se repite diez veces en un panel lateral.

---

## 6. Cómo se construye

### 6.1 Orden

| Fase | Trabajo | Criterio de aceptación |
|---|---|---|
| 1 | Fichas de diseño: color, tipografía, espacio, controles, movimiento | `DESIGN.md` escrito, `impeccable audit` sin hallazgos críticos |
| 2 | Las diez formas en `formas.js` y el escenario por scroll | Los diez latidos se recorren con el dedo y ninguno repite figura |
| 3 | Conversaciones, catálogo, pedidos con las fichas de la fase 1 | Cero bordes de agrupación, cero íconos fuera del riel |
| 4 | Despachos, recompra, resultados, integraciones | Igual |
| 5 | Tabla de especificaciones, respaldo SVG, movimiento reducido | La pieza se entiende con WebGL apagado |
| 6 | Construir el archivo único y verificarlo | La ruta de la pieza animada abre desde el archivo entregable |

La fase 6 no es trámite. Hoy el archivo entregable no contiene la pieza.

### 6.2 Dónde entra impeccable

Ya está instalado y ya produjo `PRODUCT.md`. Falta cerrar la corrida.

- Cierre o descarte la corrida detenida en `responsive`. `build/state.json` la deja abierta desde el 10 de septiembre a las 04:17 UTC.
- Abra una ronda de dirección nueva para Continuo. La anterior aprobó «Recorrido visible», que describe la estructura y no el acabado.
- Escriba `DESIGN.md`. El contrato de dirección lo exigía y nunca se escribió.
- Corra `impeccable audit` contra las 61 reglas deterministas. Esas reglas cazan exactamente lo que falla hoy: fuente delatora, degradado morado, tarjeta dentro de tarjeta, contraste, espaciado.
- Repita la compuerta del hero. La meta no es 83 % con 15 regiones en `drift`. La meta es que `flow-player` deje de ser la peor región.

### 6.3 Dónde entra ponytail

Ponytail no es un sistema de diseño. Es una disciplina de código mínimo para agentes, con una escalera de decisión antes de escribir: ¿esto necesita existir?, ¿ya existe en el código?, ¿lo trae la plataforma?, ¿lo trae una dependencia instalada?, ¿cabe en una línea?

Aplicada aquí, esa escalera decide sola:

- La pieza animada **no** necesita un segundo motor de partículas. `Estallido.jsx` ya interpola nubes de puntos entre formas nombradas. Se agregan diez generadores y nada más.
- El escenario por scroll **no** necesita una librería. `position: sticky` más `IntersectionObserver` más un `hook` de progreso. Son cuarenta líneas.
- El corte entre rutas **no** necesita un canvas 2D. Una transición de opacidad y desplazamiento lo resuelve.
- Los íconos **no** necesitan `lucide-react` completo. Doce destinos del riel, doce trazos SVG en línea.

Resultado esperado: una superficie de render en vez de tres, una dependencia menos y `styles.css` por debajo de 20 KB.

Instálelo con `npx ponytail install` sobre esta carpeta antes de empezar la fase 2.

---

## 7. Qué se conserva y qué se retira

**Se conserva**

La mitad `/propuesta` completa. El shader de partículas. La geometría medida del logo. El degradado de marca. `src/model.js` con las reglas de negocio, el reductor y la persistencia. El caso de Valentina. Las pruebas de `node --test`. La entrega en archivo único.

**Se retira**

`FlowVisual.jsx`. `ParticleTransition.jsx`. El segundo contexto WebGL. `lucide-react`. Fraunces, Instrument Serif, Manrope y Archivo dentro de `/demo`. El morado en controles. El borde de 1 px como recurso de agrupación. El panel lateral repetido en la pieza animada. El desenfoque en el cambio de ruta.

**Se reescribe**

`styles.css`, `workspace.css`, `product.css` y `cinema.css` colapsan en un solo archivo de fichas más un archivo por superficie. Hoy suman 157 KB.

---

## 8. Riesgo declarado

Continuo apuesta a la sustracción. Una pantalla sin bordes, sin íconos y sin color obliga a que la jerarquía tipográfica y el espaciado sean exactos. Un error de 8 px se nota. En la versión actual el borde perdona ese error.

Segundo riesgo: la mitad `/demo` deja de parecerse a un CRM. Un cliente que espera reconocer Salesforce tarda unos segundos más en ubicarse. Ese es el precio de no parecerse a nada.

Ninguno de los dos riesgos toca las cifras del negocio. La demo no envía mensajes, no cobra y no escribe en el CRM real.

---

## 9. Documentos hermanos

- `RESUMEN_CRAZYKIDS.md` en la raíz. La presentación y la estructura técnica completa.
- `COSTOS_Y_COBRO.md` en la raíz. Interno. No entra a la reunión.
- `crazykids-astra/PRODUCT.md`. Contexto de producto de impeccable.
- `crazykids-astra/.impeccable/recorrido-brief.md`. El contrato de dirección vigente.
- `crazykids-deck/README.md`. La presentación original y sus trampas resueltas.

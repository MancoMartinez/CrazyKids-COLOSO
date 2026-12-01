# Crazy Kids Conectado

Presentación de negocio para la dirección de Crazy Kids. App local, no un
archivo suelto: React + Vite con three.js, d3, framer-motion y zustand.

## Correr

```bash
npm install     # solo la primera vez
npm run dev     # abre http://localhost:5273
```

Para entregarle el archivo al cliente sin servidor:

```bash
npm run single  # deja un único index.html en dist-single/
```

## Manejo en la reunión

| Tecla | Qué hace |
|---|---|
| `←` `→` | Cambian de sección |
| `⌘K` | Paleta de búsqueda de secciones |
| `F` | Pantalla completa |
| `T` | Alterna claro y oscuro |

Pase el mouse sobre las notas al pie numeradas para ver la fuente completa
sin salir de la sección. En la capa 06 toque cada paso: la columna de la
derecha marca en qué etapa del embudo queda el cliente y qué paso produce cada
etapa. En la 08 escriba las cifras reales de Crazy Kids; quedan guardadas en el
navegador.

## De dónde sale la identidad

Nada del sistema visual es inventado. La geometría salió de medir
`crazykids-bot/app/static/ck-logo.png`:

- Cabeza hallada por inundación desde el borde: centro (209.6, 148.4), radio 27 px.
- Quince rayos por barrido radial de 2.880 muestras. Ángulo y largo en
  `src/data/marca.js`, con el sistema de la imagen donde 90 grados apunta abajo.
- El degradado es **vertical**, no radial: `#3939FF` plano en la corona,
  `#8B54E2` al centro, `#FB79BE` en los pies.

**La idea**: el logo es el instrumento de datos. La misma figura se transforma
según la sección, en `src/escena/formas.js`, y el embudo enciende un rayo por
etapa del CRM, coloreado por su altura. Avanzar en el embudo es bajar por el
degradado de la marca.

## Capas, no páginas

El documento no se pagina. Cada sección es una capa que deja algo en el núcleo,
y el núcleo es la figura de marca armándose durante la reunión.

- `componentes/Nucleo.jsx`: riel izquierdo. Cada capa recorrida enciende su
  rayo, de la corona a los pies. El contador dice cuántas van.
- `Corte` en `App.jsx`: el cambio de capa lo hacen cuatro bandas escalonadas
  con el filo de color que le toca a cada altura del degradado. Crecen desde la
  izquierda y salen por la derecha, así el color viaja con el borde.
- `data/secciones.js`: cada capa declara su `aporte`, la frase que el núcleo y
  el pie de página muestran.

## Tipografía

Tres registros que no se parecen entre sí, con ejes variables:

| Uso | Familia | Ajuste |
|---|---|---|
| Títulos y cifras | Fraunces | `opsz` 144, `SOFT`, `WONK` 1 |
| Texto | Archivo | `wdth` 100 |
| Rótulos en versales | Archivo | `wdth` 74, `wght` 640 |
| Dato y código | DM Mono | peso 400 |

El eje de ancho de Archivo hace el contraste entre rótulo y texto sin cambiar
de familia. Las fuentes llegan de Google Fonts: `npm run single` produce un
archivo único que **necesita internet la primera vez** para traerlas.

## Estructura

```
src/
  data/marca.js       geometría y degradado medidos del logo
  data/secciones.js   orden y rutas
  data/fuentes.js     bibliografía
  data/circuito.js    pasos, comparación y pendientes
  escena/formas.js    generadores de las seis formas de partículas
  escena/Estallido.jsx  puntos con shader propio que interpola entre formas
  escena/Escena.jsx   Canvas, halo y cámara con resorte
  componentes/        barra, núcleo, paleta ⌘K, embudo, gráfico d3, calculadora
  vistas/             una por sección
```

## Trampas ya resueltas

- **`uniforms` como objeto literal**: r3f lo reemplaza en cada render y
  `AdaptiveDpr` provoca varios. Cada reemplazo devolvía la mezcla a cero y las
  partículas nunca se ensamblaban. Van en una referencia estable.
- **`smoothstep(0.5, 0.06, d)`**: GLSL exige `edge0 < edge1`. Invertirlos es
  comportamiento indefinido y el driver Metal devuelve cero, o sea todo
  transparente.
- **`motion.line` sin `initial`**: el primer render deja `x2`/`y2` indefinidos
  y el navegador escupe errores de atributo.
- **Suma aditiva**: con 14.000 puntos superpuestos satura a blanco y se pierde
  el degradado. El factor de alfa en el fragment lo mantiene legible.
- **Destino inicial del estallido**: el efecto que cambia de forma se salta el
  trabajo cuando la forma no cambió, y al montar nunca cambia. Entrar directo a
  `/circuito` mostraba el logo en vez del embudo. El buffer de destino se
  construye con la forma de la sección de arranque.
- **CSS inyectado sin aislar**: `Nucleo` y `Embudo` usaban la clase `.et` y las
  reglas de uno borraban las del otro. Toda regla de un componente va prefijada
  con su clase raíz.
- **framer-motion escribe `transform`**: cualquier `translate` que venga del CSS
  se pierde en un elemento animado. Las placas del gráfico se anclan por borde,
  con `left` o `right`.

## Las cifras

Las etapas del embudo son las siete de `ETAPAS_PIPELINE` en
`crazykids-bot/app/crm_router.py`. El tablero tiene nueve columnas: esas siete
más `frio` y `perdido`, que son salidas y no un paso adelante.

Toda cifra de mercado lleva fuente citada en la sección final. Los datos de
operación de Crazy Kids no están porque no los tengo, y la sección 08 los pide
en vivo en vez de inventarlos.

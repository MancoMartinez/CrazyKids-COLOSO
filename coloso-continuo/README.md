# Continuo

Demo interactiva de Crazy Kids Conectado. Aplicación local en React con
escena 3D, no un HTML suelto. Las carpetas `crazykids-deck` y
`crazykids-astra` quedan intactas.

## Correr

```sh
npm install
npm run dev
```

Abre `http://127.0.0.1:5275`.

No le pases nada más al comando. Vite lee el primer argumento suelto como
raíz del proyecto: `npm run dev http://127.0.0.1:5275` deja la raíz
apuntando a una carpeta que no existe y el servidor responde 404.

## Entregar

```sh
npm run single
```

Deja `dist-single/index.html`. Abre desde el disco sin servidor, sin red y
sin fuentes remotas: la tipografía es la del sistema operativo.

## Dos piezas

**El cine** (`/cine`) explica el circuito completo en 1:10.
**El sistema** (`/app/*`) son nueve módulos navegables donde la asesora
recorre el mismo caso con sus propias manos.

| Tecla | Qué hace |
|---|---|
| `Espacio` | Reproduce y pausa el cine |
| `←` `→` | Escena anterior y siguiente |
| `⌘K` | Buscador de módulos y escenas |
| `T` | Alterna oscuro y claro |
| `F` | Pantalla completa |

## El cine

Diez escenas de siete segundos con transporte completo: reproducir,
pausar, escena anterior y siguiente, volver al inicio, barra de posición
arrastrable, reloj, velocidad de 0.5× a 2× y una tira de capítulos.

La regla que ordena la pieza: **en pantalla hay una sola figura, nunca
dos**. Las mismas 14.000 partículas recorren las diez etapas. Ninguna
nace y ninguna muere. Esa restricción es el argumento comercial: el
sistema no pierde contexto entre etapas y la animación lo demuestra en
vez de narrarlo.

| # | Escena | Forma | Aviso |
|---|---|---|---|
| 01 | Contacto | Burbuja de mensaje | Responde a las 11:47 de la noche |
| 02 | Catálogo | Malla de referencias | El precio nunca queda vencido |
| 03 | Pedido | Curva de tallas | Nadie transcribe una nota de voz |
| 04 | Cotización | Documento con total | La etapa se mueve sola |
| 05 | Aceptación | Trazo de confirmación | Nunca retrocede un cliente |
| 06 | Pago | Anillo cerrado | Validación humana obligatoria |
| 07 | Preparación | Prendas apiladas | La lista no deja despachar incompleto |
| 08 | Despacho | Ruta con punta | La guía viaja con el pedido |
| 09 | Entrega | El estallido a media asta | Nada vive en el celular del asesor |
| 10 | Recompra | El logo completo | El circuito cierra en la marca |

El circuito comercial termina dibujando la marca.

Cada escena trae su propia coreografía de cámara, un título que entra
palabra por palabra, una regla que se traza, un aviso que llega
desenfocado desde la derecha y una cifra que cuenta desde cero. El corte
de escena abre la nube en un estallido y la vuelve a cerrar, con un
barrido de luz encima.

El color sale de `colorEn` en `src/marca.js`, el degradado medido del
logo. El tono se calienta hacia la mitad del circuito y vuelve al
degradado real en los extremos, así la escena 10 cierra con el logo del
color que tiene el logo.

## El sistema

Nueve módulos con estado compartido y persistente. El caso avanza de
verdad: cada acción mueve la etapa del tablero, escribe en la bitácora y
cambia lo que ven los demás módulos.

| Módulo | Qué hace |
|---|---|
| Resumen | Cifras de la sesión, embudo de siete etapas, siguiente acción y bitácora |
| Conversaciones | Bandeja de tres tiendas, chat, ficha, completar perfil y compartir catálogo |
| Catálogo | Ocho referencias con filtro por línea, curva de tallas por color y validación real |
| Pedidos | Detalle línea por línea, historia del pedido y las acciones de cotizar, confirmar y verificar el pago |
| Despachos | Lista de preparación prenda por prenda, transportadora, guía y entrega |
| Recompra | Tiendas con historia y solicitud de nueva compra |
| Resultados | Curva del pedido y tiendas por etapa en d3, bitácora completa y exportación a CSV |
| Equipo y catálogo | Reasignar asesora y editar precios mayoristas |
| Integraciones | Inventario y contabilidad como alcance propuesto, con su efecto simulado |

La curva mínima se valida de verdad. Con tres unidades contra una curva
de seis, el botón queda bloqueado y el aviso dice cuántas faltan por
color. El pedido guarda una copia del precio del momento: cambiar el
precio en Equipo no altera un pedido ya enviado. La etapa nunca
retrocede.

## El diseño

Oscuro primero. El escenario es negro y la figura es la que emite luz.
Las superficies son vidrio: fondo translúcido, desenfoque detrás y un
filete de un píxel como canto del material. Ninguna tarjeta lleva sombra
proyectada. El degradado de marca solo aparece como luz, nunca como
relleno de un control.

Riel de 72 px solo con íconos propios. Barra superior de vidrio. Una sola
curva de movimiento, `cubic-bezier(.32,.72,0,1)`. Tipografía del sistema
con `-apple-system` primero: en el Mac de la reunión todo compone en San
Francisco real, sin descargar una sola fuente.

## El stack

Vite 5 y React 18. Three 0.169 con React Three Fiber, Drei y
postprocesado: la escena lleva bloom, viñeta, polvo de fondo con
paralaje y un halo por shader que se calienta con el avance del
circuito. Framer Motion para la tipografía cinética, los avisos, el
indicador del riel y las barras. D3 para las escalas y las curvas de
Resultados. Zustand con persistencia para el estado de la demo. React
Router 6 con HashRouter, para que el archivo único abra desde el disco.

Sin librería de íconos: quince trazos propios en `src/Iconos.jsx`. Sin
fotografía: seis siluetas de prenda en `src/Prenda.jsx`, con el espacio
de la foto real ya reservado. Sin fuentes remotas. Sin Tailwind.

## Trampas resueltas

- `uniforms` en una referencia estable. Como objeto literal, r3f lo
  reemplaza en cada render y la mezcla vuelve a cero.
- **Los buffers de arranque van memorizados.** Pasarlos como `.slice()`
  dentro de `args` los recrea en cada render: r3f reconstruye el
  `bufferAttribute` con la forma original y la figura vuelve sola a la
  primera nube. Es la misma trampa de los uniforms, en el atributo.
- `smoothstep` exige `edge0 < edge1`. Invertirlos deja el driver Metal
  devolviendo cero, o sea todo transparente.
- Al cruzar una escena, la mezcla salta al valor nuevo sin amortiguar. En
  el borde las dos parejas de nubes ocupan la misma posición, así que el
  salto es continuo. Amortiguarlo corre la forma al revés.
- Cada forma se sostiene al entrar y al salir. Sin esa pausa solo queda
  armada un instante y no se alcanza a leer.
- `align-items: center` en la rejilla del escenario dejaba el lienzo en
  altura cero. Los hijos absolutos de una rejilla no son items en flujo:
  el escenario necesita ser su propio contenedor posicionado.
- Sin `AnimatePresence` en las rutas. Con `mode="wait"` el módulo nuevo
  espera a que termine la salida del anterior, y la salida del cine
  arrastra el desmontaje de un canvas con postprocesado.
- Composición aditiva en oscuro, normal en claro. Sobre hueso la suma
  aditiva quema a blanco y se pierde el degradado.

## Estructura

```
src/marca.js          geometría y degradado medidos del logo
src/formas.js         las diez nubes de puntos
src/Puntos.jsx        el shader que interpola entre formas
src/Escena.jsx        canvas, cámara, bloom, viñeta, polvo y halo
src/Cine.jsx          las diez escenas y el transporte
src/App.jsx           riel, barra, rutas y buscador
src/tienda.js         estado de la demo en zustand con persistencia
src/datos.js          escenas, referencias y tiendas
src/modulos/          los nueve módulos del sistema
src/estilo.css        las fichas de diseño
src/cine.css          el escenario y el transporte
```

## Alcance

Todo corre en el navegador. No envía WhatsApp, no procesa pagos y no
escribe en el CRM de producción. Sirve para ver, explicar y aprobar.

Las referencias del catálogo salen de `crazykids-bot/app/catalog_seed.py`
y son datos de muestra: Crazy Kids todavía no entrega el maestro real ni
la fotografía. Las cifras del cine describen el pedido de ejemplo. Las
cifras de operación de Crazy Kids no están porque no las tengo, y esta
demo no las inventa.

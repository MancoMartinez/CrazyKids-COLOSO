# Crazy Kids Conectado · resumen de la presentación y del sistema

Documento de referencia. Septiembre de 2026.
Cubre tres cosas: en qué se apoya la presentación, cómo está construida por dentro y qué
queda por consolidar cuando la reunión ya haya pasado.

---

## 1. El encargo, en una línea

Existen dos piezas y no se deben confundir.

| Pieza | Dónde vive | Estado |
|---|---|---|
| El sistema comercial | `~/Desktop/CrazyKids/crazykids-bot`, desplegado en Fly.io | En producción |
| La presentación que lo explica y lo vende | `~/Desktop/CrazyKids/crazykids-deck`, app local | Terminada, v3 |

El sistema lleva meses corriendo con el número verificado de Crazy Kids. La presentación
es el instrumento para que la dirección entienda qué compró y qué falta.

---

## 2. La presentación

### 2.1 En qué está basada

La tesis nace del cruce de dos series que casi nadie mira juntas.

**Nacen menos niños.** Colombia registró 433.678 nacimientos en 2025, la cifra más baja
en diez años, con una caída de 4,5% frente a 2024. En 2008 el país pasaba de 715.000.
Se perdieron cerca de 280.000 nacimientos anuales en diecisiete años.

**El mercado crece igual.** La ropa infantil colombiana cerró 2025 en USD 1.400 millones
y proyecta 2,70% anual hasta USD 1.830 millones en 2035. El sistema moda completo movió
$36,7 billones.

La conclusión operativa cabe en una frase: el crecimiento ya no llega solo. Sale del
bolsillo de familias que gastan más por hijo y de la participación que unas marcas le
quitan a otras. Para un mayorista eso significa que cada tienda que ya compra vale más
hoy que hace cinco años. Defender la cartera dejó de ser mantenimiento. Es la estrategia.

Ese razonamiento justifica el CRM sin hablar de tecnología ni una sola vez.

### 2.2 Qué busca

Una decisión, no un aplauso. La reunión es virtual, la dirige el desarrollador y hay tres
personas de Crazy Kids del otro lado: la dueña, la persona de marca y contenido, y quien
decide. Cada una necesita ver su propio beneficio antes de aprobar nada.

Tres reglas de honestidad rigen el documento entero:

1. Ninguna cifra de operación de Crazy Kids está inventada. El desarrollador no las
   tiene. La sección 08 las pide en vivo y calcula el retorno en pantalla.
2. Toda cifra de mercado lleva fuente citada y enlazada al final.
3. Los pasos del circuito que no mueven la etapa del CRM van marcados como tales. Un
   tablero que finge avance no sirve para pronosticar.

### 2.3 Las once pantallas

Cada sección es una capa y declara qué deja en el núcleo.

| # | Capa | Qué aporta |
|---|---|---|
| | Portada | Nacen menos niños. El mercado crece igual. |
| 01 | Punto de partida | El sistema que ya corre |
| 02 | El mercado | Retener pesa más que captar |
| 03 | El canal | La venta ocurre en WhatsApp |
| 04 | El problema del PDF | El catálogo viejo cobra caro |
| 05 | Lo construido | Cuatro piezas conectadas |
| 06 | El circuito | De un saludo a un pedido |
| 07 | Qué cambia para cada rol | Tres roles, tres ganancias |
| 08 | El número | Cuánto vale un punto de cierre |
| 09 | Lo que falta | Cinco tareas para arrancar |
| | Fuentes | Origen de cada cifra |

Contenido por capa, resumido:

- **01** presenta lo que ya opera: nueve columnas en el tablero, atención 7/7, pruebas
  automáticas antes de cada actualización, cero digitación manual.
- **02** monta el cruce de natalidad contra tamaño de mercado y cierra con la
  estacionalidad: diciembre concentra 11,2% de las ventas anuales del sistema moda.
- **03** sostiene el canal con datos duros. Entre 92% y 94% de los colombianos conectados
  usan WhatsApp cada mes. Las transacciones cerradas dentro de una conversación crecieron
  85% en Latinoamérica durante 2025. El comercio electrónico colombiano cerró en $145,4
  billones. El 58% de las empresas con WhatsApp Business API ya lo tienen conectado a un
  CRM, y Crazy Kids está dentro de ese 58%.
- **04** desarma el PDF. El 73% de los compradores mayoristas prefiere comprar en línea.
  STANCE reportó ahorros superiores a USD 170.000 al año al migrar sus catálogos.
  NuORDER arranca cerca de USD 7.000 al año y su costo total a tres años va de USD 75.000
  a USD 300.000. Ninguna pyme colombiana paga eso.
- **05** describe las cuatro piezas: bot de entrada, tablero de memoria, catálogo de
  pedido, aviso de salida. La palabra que importa es conectado.
- **06** despliega los nueve pasos del circuito contra las siete etapas del embudo.
- **07** separa el beneficio por rol y añade la tabla de seis momentos de la semana, antes
  y después.
- **08** es una calculadora de retorno en vivo. Tres campos son hechos que solo Crazy Kids
  conoce, el cuarto es supuesto y está marcado como tal. Las cifras quedan guardadas en el
  navegador.
- **09** lista los cinco pendientes con su dueño. Tres son de Crazy Kids, dos son del
  desarrollo.

### 2.4 El sistema visual

**Nada de la identidad es inventado.** La geometría salió de medir
`crazykids-bot/app/static/ck-logo.png`. La cabeza se halló por inundación desde el borde,
centro en 209.6, 148.4 y radio 27 px. Los quince rayos salieron de un barrido radial de
2.880 muestras. El degradado es vertical y no radial: `#3939FF` plano en la corona,
`#8B54E2` al centro, `#FB79BE` en los pies.

**El logo es el instrumento de datos.** No va pegado en una esquina como sello. La misma
figura se transforma según la sección y el medidor del embudo enciende un rayo por etapa
del CRM, coloreado por su altura. Avanzar en el embudo es bajar por el degradado de la
marca.

**Capas, no páginas.** El documento no se pagina. Cada capa deja algo en el núcleo, y el
núcleo es la figura de marca armándose durante la reunión. El riel izquierdo enciende un
rayo por capa recorrida. Al llegar a 10 de 10 los rayos que sobran se encienden y la
figura cierra completa. Lo mismo pasa en el embudo al llegar a la etapa 7 de 7.

**El corte entre capas** son cuatro bandas escalonadas con el filo del color que le toca a
su altura en el degradado. Crecen desde la izquierda y salen por la derecha, así el color
viaja con el borde. Detrás pasa un numeral fantasma con el número de la capa. El pie
anuncia el aporte de la capa siguiente.

**Las partículas.** Una sola escena three.js persistente detrás de todo el documento.
Catorce mil puntos con ShaderMaterial propio que interpolan entre seis formas: la figura
de marca, dos bandas que se cruzan, un embudo de canal, cuatro racimos, el embudo de siete
escalones y una dispersión esférica. Las partículas viajan en arco y no en línea recta.
La cámara se mueve con resorte.

**Tipografía.** Tres registros que no se parecen entre sí, todos con ejes variables.

| Uso | Familia | Ajuste |
|---|---|---|
| Títulos y cifras | Fraunces | `opsz` 144, `SOFT`, `WONK` 1 |
| Texto corrido | Archivo | `wdth` 100 |
| Rótulos en versales | Archivo | `wdth` 74, `wght` 640 |
| Dato y código | DM Mono | peso 400 |

El eje de ancho de Archivo produce el contraste entre rótulo y texto sin cambiar de
familia. Se botaron Newsreader e IBM Plex por genéricos.

**Bordes propios.** Lomo de degradado a la izquierda de cada sección, escuadra desplazada
en la esquina inferior derecha y regla de medición hecha con `repeating-linear-gradient`.
Cero caja redondeada. Las tablas perdieron la cuadrícula completa: la columna del antes va
en tinta apagada y la del ahora lleva un filo violeta que se enciende al pasar el mouse.

**El cruce del mercado se rehízo en dos carriles independientes.** Dibujar dos series con
escalas distintas como una sola línea en V leía como un dato único que baja y sube. Cada
carril lleva su propia escala, su propio rango de años y su placa de valor anclada por
borde. El pie lo dice sin adornos: comparar la altura de un carril contra el otro no
significa nada.

### 2.5 Reglas de lenguaje

Aplican a todo el texto del documento y a los mensajes del bot.

1. Nada de adversativos correctivos. Fuera "sin embargo", "no obstante", "aunque". Las
   contradicciones van como corrección técnica directa. Punto seguido.
2. Nada de incisos. Ni guion largo ni paréntesis para inyectar contexto lateral. Si el
   dato importa, va en oración propia. Si no importa, se borra.
3. Asimetría sintáctica. Una oración de cuarenta palabras seguida de una de cuatro.
4. Modo imperativo y voz activa. Cero "cabe destacar", cero "es importante señalar".
5. Cero adjetivos cualitativos vacíos. Especificidad técnica o nada.

Se suma la regla de marca: no usar `—` ni `-` como puntuación de prosa. Los guiones dentro
de identificadores se quedan, como `CK-1042` o la talla `0-3M`.

### 2.6 Cómo se corre y cómo se entrega

```bash
cd crazykids-deck
npm install     # solo la primera vez
npm run dev     # http://localhost:5273
npm run single  # deja un index.html único en dist-single/
```

| Tecla | Qué hace |
|---|---|
| `←` `→` | Cambian de capa |
| `⌘K` | Paleta de búsqueda |
| `F` | Pantalla completa |
| `T` | Alterna claro y oscuro |

El archivo único necesita internet la primera vez para traer las fuentes de Google. Queda
pendiente incrustarlas en base64 si se quiere entrega totalmente sin red.

---

## 3. Estructura técnica actual

### 3.1 La presentación

Vite 5 y React 18. Enrutado con HashRouter para que el archivo único funcione abriéndolo
desde el disco.

| Frente | Herramienta |
|---|---|
| Escena y partículas | three.js 0.169, @react-three/fiber, drei, @react-spring/three |
| Gráficos | d3 7 para escalas, línea, área y animación de trazo |
| Movimiento | framer-motion 11 |
| Estado | zustand 5 con `persist`, guarda capas recorridas y cifras de la calculadora |
| Diálogo y tooltip | Radix |
| Estilos | Tailwind 4 y CSS propio por componente |
| Entrega | vite-plugin-singlefile |

```
crazykids-deck/src/
  data/marca.js        geometría y degradado medidos del logo
  data/secciones.js    orden, rutas y aporte de cada capa
  data/circuito.js     nueve pasos, comparación y pendientes
  data/fuentes.js      bibliografía con enlace
  escena/formas.js     generadores de las seis formas de partículas
  escena/Estallido.jsx puntos con shader propio que interpola entre formas
  escena/Escena.jsx    Canvas, halo y cámara con resorte
  componentes/         barra, núcleo, paleta, embudo, gráfico, calculadora
  vistas/              una por capa
```

Volumen verificado: 2.981 líneas entre JSX, JS y CSS.

**Trampas ya resueltas y documentadas en el README del deck.** `uniforms` como objeto
literal en JSX se reemplaza en cada render y borra el progreso de la animación.
`smoothstep` con los bordes invertidos devuelve cero en el driver Metal y deja todo
transparente. `motion.line` sin `initial` escupe errores de atributo. La suma aditiva con
catorce mil puntos satura a blanco. El buffer de destino inicial debe construirse con la
forma de la sección de arranque. Dos componentes que inyectan estilo global comparten
espacio de nombres y se pisan. framer-motion escribe el `transform` del elemento y borra
cualquier `translate` que venga del CSS.

**Cómo se verifica.** Chrome sin cabeza no avanza `requestAnimationFrame` con
`--virtual-time-budget`, así que nada se anima y las capturas salen en blanco. Usar
Playwright con `--use-gl=angle --use-angle=metal` y esperas reales.

### 3.2 El sistema en producción

Python 3.11 con FastAPI, SQLAlchemy 2 y SQLite. Configuración tipada con
`pydantic-settings`, logs JSON con `structlog`, cliente HTTP `httpx` contra la WhatsApp
Cloud API oficial. Desplegado en Fly.io como `crazykids-bot`, región `iad`, 256 MB, con
volumen persistente montado en `/data` y health check cada 30 segundos.

Volumen verificado: 6.687 líneas de Python incluidas las pruebas, 4.631 líneas entre
plantillas HTML y estáticos, 40 rutas declaradas, 158 funciones de prueba en cinco
archivos.

**Tres productos integrados dentro del mismo servicio.**

**a. Bot de calificación en WhatsApp.** Máquina de estados determinística, sin IA y sin
NLP. Captura nombre, tipo de cliente, ciudad, si compró antes y qué tan pronto necesita el
pedido, todo con botones. Separa al mayorista del comprador por unidad y al minorista lo
deriva. Al terminar avisa al vendedor con los datos organizados y un enlace para
responder. En estado de espera responde solo a intenciones de menú, catálogo, ubicación y
asesor, con ventana de silencio de 30 minutos para no pisar la conversación humana y
reactivación a los 7 días de inactividad.

Decisiones de diseño que sostienen el bot: idempotencia por `wamid` en la tabla
`processed_messages` porque Meta reintenta los webhooks, `FlowService` puro que devuelve
mensajes en vez de enviarlos y por eso se testea sin red, y persistencia del cambio de
estado antes de llamar a Meta para que un fallo de envío no desincronice la máquina.

**b. CRM comercial.** Tablero por etapas con tarjetas arrastrables, actualización en vivo
por SSE, bitácora fechada de cada movimiento con responsable, asignación de asesores,
vista lista con filtros y ordenamiento, y analítica. Login con rol, admin aparte.

El enum `EtapaCRM` declara once estados. El tablero pinta nueve. El embudo son siete.

| # | Etapa | Quién la mueve |
|---|---|---|
| 1 | Nuevo lead | El bot, al crear la ficha |
| 2 | Contactado | El asesor |
| 3 | Interesado | El sistema, cuando entra un pedido del catálogo |
| 4 | Cotización enviada | El sistema, al marcar el pedido cotizado |
| 5 | Pendiente de pago | El sistema, al marcar el pedido confirmado |
| 6 | Venta exitosa | El asesor |
| 7 | Cliente recurrente | El asesor |
| | Frío y Perdido | Salidas, no pasos adelante |

**c. Portal de catálogo mayorista.** Reemplaza el PDF de Publuu. El asesor genera un
enlace por cliente desde la ficha, el cliente abre `/c/{token}` y ve el catálogo con el
nombre de su tienda arriba. Sin login y sin registro: el token es la credencial y solo
desbloquea ver y pedir. Arma el pedido en la matriz de talla por color, que es el patrón
estándar del mayoreo. La curva mínima se valida como suma de todas las tallas de la
referencia y devuelve 422 con la lista de faltantes.

Modelos: `Producto` con referencia única, tallas y colores en JSON, precios en enteros
COP, curva mínima y estado de stock. `Pedido` con código propio, estado y canal.
`PedidoItem` con instantánea de nombre y precio para que el histórico no cambie si suben
los precios. `Lead.portal_token` guarda el token del enlace.

Hoy carga 28 referencias de muestra sembradas al arranque, idempotentes por referencia.
Sin fotografía: `ck-prendas.js` dibuja 14 siluetas por categoría sobre la trama de rayos.
El campo `imagen_url` ya existe y las fotos reales ocupan el mismo espacio.

**Sistema de diseño compartido.** `app/static/ck.css` es la única fuente de color,
tipografía y componentes del CRM y del portal. Recolorear la marca es tocar el bloque
`:root` de ese archivo. El estallido radial del logo funciona como motivo estructural:
medidor de ocho rayos en abanico en lugar de barras de progreso, wash radial detrás de los
encabezados, estallido a escala de pantalla en el login y trama de rayos como fondo de los
placeholders de producto.

### 3.3 El circuito, paso por paso

Nueve pasos contra siete etapas. Dos pasos no mueven la etapa y el documento lo dice.

| Paso | Quién | Qué pasa | Etapa que produce |
|---|---|---|---|
| 01 | Cliente | Escribe al WhatsApp y el bot lo califica con botones | Nuevo lead |
| 02 | Sistema | La ficha llega al tablero y el asesor recibe el aviso | No mueve la etapa |
| 03 | Asesor | Responde y genera el enlace del catálogo | Contactado |
| 04 | Cliente | Arma el pedido en la cuadrícula de tallas | No mueve la etapa |
| 05 | Sistema | El pedido entra al tablero con su código y su bitácora | Interesado |
| 06 | Asesor | Marca el pedido como cotizado | Cotización enviada |
| 07 | Asesor | Marca el pedido como confirmado | Pendiente de pago |
| 08 | Asesor | Entra el pago y arrastra la tarjeta | Venta exitosa |
| 09 | Cliente | La tienda vuelve a pedir | Cliente recurrente |

El mapeo se verificó leyendo el código, no de memoria. El pedido del catálogo mueve a
interesado en `catalog_router.py`. Cotizado y confirmado mueven en `crm_router.py`. Venta
exitosa y cliente recurrente los mueve una persona.

### 3.4 Producción, credenciales e infraestructura

- Número LIVE verificado: **+57 322 7316544**, nombre verificado CrazyKids, estado
  CONNECTED.
- Webhook `https://crazykids-bot.fly.dev/webhook`, suscrito a `messages`, verificado.
- El token permanente y el App Secret quedaron alineados en la misma app de Meta tras un
  mes de caída por credenciales huérfanas. Causa raíz: dos apps distintas, una dueña del
  token y otra dueña del webhook, con firma HMAC que no cuadraba. Ya resuelto y verificado
  en vivo.
- Costo operativo real medido: Fly.io entre USD 7 y 10 al mes. WhatsApp cerca de cero
  porque las conversaciones que inicia el cliente son gratis en la ventana de 24 horas.
  Menos de $35.000 al mes en total.

---

## 4. Lo que falta y lo que se consolida después

### 4.1 Los cinco pendientes que entran a la reunión

Tres dependen de Crazy Kids.

1. **Entregar el maestro de productos real.** Referencias, tallas, colores, precio
   mayorista y curva mínima de cada prenda. Hoy hay 28 referencias de muestra en su lugar.
2. **Definir quién carga y actualiza el catálogo.** El rol de marca y contenido es el
   candidato natural. La pantalla ya existe y no exige conocimiento técnico.
3. **Fotografía de producto.** El catálogo funciona hoy con siluetas dibujadas por
   categoría. El espacio de la foto real ya está reservado y su llegada no obliga a rehacer
   nada.

Dos dependen del desarrollo.

4. **Cambiar el enlace que manda el bot.** `flow.py` y `message_builder.py` todavía envían
   el PDF de Publuu a través de `settings.catalog_url`. Debe pasar a enviar el enlace
   personalizado del portal, con el token del lead ya generado.
5. **Publicar la aplicación ante Meta.** Último trámite para que el bot responda a
   cualquier número y no solo a los destinatarios de prueba.

### 4.2 Deuda técnica abierta

**Etapas huérfanas.** `PATCH /crm/api/leads/{id}/etapa` valida contra los once estados del
enum. El tablero solo pinta nueve. Mover un lead a `en_preparacion` o `enviado` devuelve
200 y el lead desaparece del kanban porque ninguna columna lo recoge. Dos salidas:
agregar las dos etapas a `ETAPAS_ORDER`, `ETAPA_LABELS` y `ETAPAS_PIPELINE`, o restringir
la validación del PATCH a las nueve del tablero. Sin decidir.

**Espejo de colores duplicado.** `ETAPA_COLORS` en `crm_router.py` tiene una copia en JS
dentro de `crm_kanban.html`. Cambiar uno sin el otro descuadra el tablero.

**Alias heredados en `ck.css`.** El bloque final mapea nombres viejos de tokens a los
nuevos. Se borra cuando las plantillas se renombren por dentro.

**Endpoints de siembra en producción.** `POST /crm/admin/seed-demo` y `/crm/admin/seed-30`
meten datos de ejemplo. `seed-30` además importa un script que el Dockerfile no copia y
falla en Fly. Conviene bloquearlos por entorno.

**Base de datos.** SQLite sobre volumen de Fly aguanta la etapa actual. Migrar a Postgres
es cambiar `DATABASE_URL` y correr la migración de esquema.

### 4.3 Qué se consolida cuando la presentación ya se aprobó

Orden sugerido, de menor a mayor esfuerzo.

**Fase 1. Cerrar el circuito real.** Publicar la app ante Meta, cambiar el enlace del bot
al portal propio, cargar el maestro de productos y apagar las 28 referencias de muestra.
Al terminar esta fase el sistema opera con datos reales frente a clientes reales y el PDF
de Publuu queda retirado del todo.

**Fase 2. Catálogo online público.** Hoy `/catalogo` sirve la versión sin cliente
identificado y funciona para compartir en redes o para consultar desde una feria. Falta
darle dominio propio, fichas indexables por referencia, fotografía real y compartición por
enlace directo a una prenda. El mismo motor sirve a los dos usos: enlace personalizado
para el mayorista con su nombre, catálogo abierto para captar.

**Fase 3. El bot con más función.** Lo que hoy hace es calificar y avisar. Lo que puede
hacer sin cambiar de arquitectura:
- Enviar el enlace del portal ya con el token del lead, sin que el asesor lo genere a mano.
- Consultar el estado de un pedido por su código directamente en el chat.
- Reenviar el resumen del último pedido para repetir compra con un botón.
- Avisar automáticamente cuando entra una colección nueva a los mayoristas de una ciudad.
- Plantillas de Meta para iniciar conversación fuera de la ventana de 24 horas, que es lo
  único que hoy bloquea el contacto en frío.
- Recordatorio de cotización sin respuesta a los dos días.

**Fase 4. CRM más profundo.** El tablero ya tiene bitácora, responsables, analítica y
tiempo real. Falta lo que convierte el tablero en herramienta de dirección:
- Tabla de usuarios de verdad. Hoy `responsable` es texto libre que el asesor escribe.
- Pronóstico por etapa, con el valor de los pedidos abiertos ponderado por probabilidad.
- Metas por asesor y por mes.
- Alertas de lead estancado, medidas contra la fecha del último movimiento.
- Exportación a Excel para contabilidad.
- Resolver las etapas huérfanas y activar `en_preparacion` y `enviado` como columnas
  reales, que es lo que hace falta para seguir el despacho.

**Fase 5. Integración hacia afuera.** Conectar el pedido confirmado con facturación y con
inventario. Ese es el salto que convierte el sistema en la columna vertebral de la
operación y el que exige decisión de Crazy Kids sobre qué software contable usan hoy.

**Transversal. La infraestructura.** El cobro es pago único. El servidor cuesta todos los
meses para siempre. Cerrar eso por escrito antes de firmar: traspasar la cuenta de Fly.io
a Crazy Kids. El WABA de Meta ya tiene tarjeta propia.

---

## 5. Las fuentes

Nueve referencias, todas citadas dentro del documento con nota al pie y listadas en la
última pantalla con enlace.

| # | Fuente | Qué aporta |
|---|---|---|
| 1 | DANE, Estadísticas Vitales, boletín II semestre 2025 preliminar | Nacimientos, fecundidad, serie histórica |
| 2 | Expert Market Research, Colombia Children's Clothing Market | Tamaño 2025 y proyección a 2035 |
| 3 | Inexmoda, Observatorio Sistema Moda, diciembre 2025 | Gasto sectorial y estacionalidad |
| 4 | Blip, estadísticas de WhatsApp Business en Latam 2026 | Penetración, transacciones, formularios, CRM |
| 5 | Cámara Colombiana de Comercio Electrónico, informe 2025 | Ventas y transacciones en línea |
| 6 | RepSpark y JOOR sobre line sheets digitales | Errores de pedido y el caso STANCE |
| 7 | WizCommerce, NuORDER Pricing 2026 | Precio de entrada y costo a tres años |
| 8 | Portafolio, análisis DANE sobre natalidad | Contexto de la desaceleración |
| 9 | Infobae Colombia, la moda como sector en crecimiento | Desempeño del sector |

---

## 6. Documentos hermanos

| Archivo | Para qué sirve | Circulación |
|---|---|---|
| `crazykids-deck/README.md` | Cómo correr la presentación y trampas resueltas | Técnica |
| `crazykids-bot/README.md` | Montaje del bot, Meta, webhook y variables | Técnica |
| `COSTOS_Y_COBRO.md` | Anclas de mercado y los tres números de precio | **Interno. No entra a la reunión** |

El documento de costos trae su propio conteo de líneas y endpoints, hecho en una medición
anterior. Las cifras de este resumen se contaron el 8 de septiembre de 2026 sobre el
árbol actual.

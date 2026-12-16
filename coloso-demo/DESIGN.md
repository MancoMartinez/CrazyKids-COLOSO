---
name: Crazy Kids · Recorrido visible
description: A guided commercial workspace with optical white, cool silver, and iris controls.
colors:
  paper: "#f3f5f8"
  surface: "#fff"
  ink: "#10162d"
  muted: "#65718a"
  line: "#e4e8f0"
  lilac: "#eeeaff"
  violet: "#523af0"
  violet-dark: "#412bd2"
  green: "#24704d"
typography:
  headline:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-.035em"
  title:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    letterSpacing: "-.03em"
  body:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "15px"
    lineHeight: 1.65
  label:
    fontFamily: "'Archivo Variable', -apple-system, sans-serif"
    fontSize: "14px"
rounded:
  tag: "6px"
  field: "9px"
  button: "10px"
  rail-item: "12px"
  panel: "16px"
  theater: "20px"
spacing:
  compact: "8px"
  inset: "16px"
  panel: "22px"
  roomy: "24px"
components:
  button-primary:
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "11px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "11px 16px"
  field:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.field}"
    typography: "{typography.label}"
  navigation-item:
    rounded: "{rounded.rail-item}"
    padding: "10px 2px"
  status-chip:
    backgroundColor: "{colors.lilac}"
    rounded: "{rounded.tag}"
    padding: "5px 9px"
  context-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "22px"
---

# Design System: Crazy Kids · Recorrido visible

## Overview

**Creative North Star: "Recorrido visible"**

Recorrido visible is the approved product world for the commercial adviser: optical white surfaces on cool silver, dark blue ink, and iris controls with contained depth. Familiar controls and an always visible journey keep conversation and commercial context together.

This system governs demo routes only. The proposal retains its existing identity. Preserve the original Crazy Kids logo and use initials for the fictional people; the approved composition is .impeccable/mocks/recorrido-a.png.

**Key Characteristics:**

- Optical white and cool silver surfaces.
- Iris controls with restrained depth.
- Continuous journey and readable commercial context.

This is an extraction of the implemented system, not a QA verdict. Source authority: `src/workspace.css`, `WorkspaceChrome.jsx`, `JourneyGuide.jsx`, `FlowVisual.jsx`, and `FlowExperience.jsx`.

## Colors

### Primary

Iris uses `violet` for emphasis, `violet-dark` for deeper accent vocabulary, and `lilac` for quiet contextual fills. Primary buttons use the implemented iris gradient recorded in the sidecar.

### Secondary

`green` identifies completed profile information. Completion is also expressed with words and icons.

### Neutral

Optical white `surface` supports reading; cool silver `paper` separates the workspace from its containers. Dark blue `ink` carries primary information, `muted` carries supporting copy, and `line` separates surfaces.

**The Route Boundary Rule.** This palette applies to demo routes; preserve the proposal's existing identity.

## Typography

Archivo Variable is the demo's shared heading, body, and control face, with the system fallbacks in the frontmatter. Its compact sans forms support a sophisticated working product.

The headline role comes from the flow heading; title comes from module page titles; body comes from the explanatory caption; label comes from standard controls. These are observed roles, not a mathematical scale. Conversation text is larger: desktop bubbles use (20px / 1.35), switch to (17px / 1.5) below the wide breakpoint, and (14px / 1.55) on mobile. Captions stop at (66ch). Time and stage numbers use tabular numerals.

## Layout

The desktop shell has a (106px) navigation rail and (80px) header, with a five-column journey band (117px high). The inbox uses a (1.81fr / 1fr) split with a (340px) context minimum and (14px) gap. These are the final CSS measurements; the surface brief's early measurements are directional.

At (1400px), header and conversation spacing compress. At (1100px), the rail becomes (90px), search becomes an icon control, and chapters become five columns. At (800px), the header is sticky (68px), the rail becomes a menu drawer, and conversation/profile switch through two explicit tabs. Most modules collapse to one column.

The mobile flow uses CSS ordering: heading, film, playback controls, explainer, chapters, reduced-motion note. Keep the controls immediately beneath the film. Standard panel insets vary by context; use the observed spacing vocabulary rather than forcing every container onto one padding.

## Elevation & Depth

Surfaces combine thin cool borders, faint ambient shadows, and restrained inset highlights. Primary actions carry stronger depth than reading panels. Panels use `0 3px 12px #202c4403`; primary buttons use `inset 0 1px 0 #ab9bff,0 3px 6px #4430be14`. Hover raises primary buttons by (1px); pressed controls move down and scale slightly.

The 3D preview uses physical white and iris tiles connected by particles. Its camera recalculates field of view against the preview aspect ratio so both tiles fit. This geometry is an interactive scene, not a raster.

## Shapes

Panels have softly curved corners; fields and buttons use tighter curves. Circular journey nodes, avatar initials, and playback controls provide a distinct small-scale vocabulary. Fine borders separate adjacent whites. Chat containers clip their interiors while messages retain their external identity markers.

## Components

### Buttons

Primary and dark variants share the iris gradient with white text, a thin iris border, and inset highlight. Standard controls have a (45px) minimum height; the profile completion action is (53px). Secondary buttons are white with a cool border and a faint shadow. Hover, focus, pressed, and disabled states remain distinct. Focus uses a (2px) outline with (3px) offset; disabled buttons lower opacity and remove shadow.

### Inputs / Fields

Fields use white, a cool border, and softly curved corners. Focus adds an iris border and small shadow. Keep native input and select semantics. The chat composer is a distinct bordered group with its own square send control.

### Navigation

The rail combines outlined icons and small labels, with a lilac active surface. Its active item exposes the current page. The five journey phases expose the current step, completed checks, and progress tracks. Clicking a phase navigates without performing its business operation.

### Chips

Compact rounded chips pair readable status text with restrained lilac, green, or amber fills. They communicate state rather than replace action buttons.

### Cards / Containers

White bordered cards hold profile details and module content. The preview card has a framed 3D stage, a circular play affordance, and a readable description. Hover or keyboard focus activates the preview animation.

### Flow player

Ten scenes span (70 seconds). Native range and speed controls accompany play/pause, reset, previous, and next. Seeking or selecting a chapter pauses playback. A hidden document pauses the timeline; hidden or offscreen visuals stop continuous rendering. Reduced motion removes continuous 3D movement and CSS animation while preserving steps and explanations. Canvas failure provides a text-and-icon fallback.

Short native Web Audio cues respect the explicit header mute control and document visibility. Audio failure never blocks an action.

## Do's and Don'ts

- Do scope this product world to demo routes.
- Do preserve the original logo and use initials for people.
- Do retain visible focus, explicit sound control, and reduced motion support.
- Do keep playback controls directly after the film on mobile.

- Don't substitute a static image for the interactive flow.
- Don't let exploring stages execute commercial actions.
- Don't claim visual QA passed until the final review verdict exists.


## Internal operations surface

The operations surface uses separate role workspaces, not the commercial rail or station tabs. A 76px header identifies the user and area; a 215px text navigation column contains only that role's tasks. Adiela uses a document form, Administration a compact allocation table, and Warehouse a recipient/progress column beside large packing rows with 48–54px controls. The profile chooser lives outside the workspaces. White/silver/iris and Archivo remain shared. At 950px the sidebar becomes horizontal navigation; at 650px packing controls stack. Printable order copies preserve the paper document's field structure on A4.

## Capa «Taller» de COLOSO (2 de diciembre de 2026)

COLOSO toma su forma del oficio de confección. Vive en `src/taller.css` (va después de `operations.css`), `src/ui/BrandMark.jsx` y `src/ui/icons.jsx`. Solo cambia la apariencia; no toca reglas ni datos.

- **Fondo crudo tostado** `#e8dfd0` con trama de tejido y luces del degradado del logo (azul `#3939ff` arriba, rosa `#fb79be` abajo). El logo de marca, en tinta del área al 6 %, gira detrás de la ventana (240 s por vuelta).
- **Ventana de trabajo**: lienzo `#fffdf9`, radio 22 px, sombra en tres capas teñida con el color del área, pespunte interior a 7 px y un hilo animado en el borde superior.
- **Hilo por área** (`--area`): Ventas `#523af0`, Locales `#b8286f`, Admin. de locales `#3939ff`, Bodega `#9a5b00`, Corte y Producción `#0e7a6e`, Administración `#141a33`. Colorea la etiqueta del encabezado, el subrayado de los títulos, la sombra de la ventana y el acento de los iconos.
- **Puntadas**: divisiones de tabla, encabezado y menú con línea punteada (hilván). El total de una tabla lleva pespunte doble en tinta.
- **Botones cosidos**: puntada interior a −6 px que se vuelve continua al pasar el cursor, relieve de 2 px que baja al presionar, foco con anillo mostaza `#e3a21a`.
- **Etiqueta de talla**: la talla de empaque y la etiqueta del área usan la forma de etiqueta (punta a la izquierda).
- **Molde**: tarjetas de pedido, destinatarios y despachos con esquinas cortadas de 14 px; los vacíos muestran una pieza de molde.
- **Avance como hilo**: tramo punteado por coser, tramo continuo cosido en el color del área.
- **Iconos propios** (`src/ui/icons.jsx`): trazo 1,7 sobre 24, con un detalle en `--ic-accent`. Reemplazan a lucide en los menús de todas las áreas.
- **Entrada**: el logo se inclina en 3D con el puntero, con sombra proyectada y un reflejo que sigue la luz; los rayos se arman uno a uno.
- **Movimiento reducido**: `prefers-reduced-motion` apaga giro, hilo, armado de rayos e inclinación.
- **Impresión**: sin marca de agua ni sombras.

La transición de partículas queda solo fuera de las pantallas de COLOSO.

Segunda pasada (2 de diciembre): tres planos que no se confunden. Fondo `#e8dfd0` con trama visible, ventana `#f8f5ef` con borde `#d6cdbd`, paneles y cifras en blanco con borde de papel y canto inferior. El encabezado de trabajo es una barra de tinta `#141a33` con puntada mostaza; el menú es sólido y no deja ver el contenido al desplazarse.

- **Títulos**: Bricolage Grotesque Variable (tamaño óptico automático). h1 40 px/800, h2 25 px/750, h3 19 px/700. Cuerpo en Archivo.
- **Etiquetas**: DM Mono 11 px en mayúsculas y en el color del área para migas de pan, encabezados de tabla y nombres de cifras.
- **Cifras**: Bricolage 32 px/800 con números tabulares, dentro de una tarjeta con puntada interior.

Tercera pasada (2 de diciembre): profundidad.

- **Fondo vivo**: `src/ui/TallerBackdrop.jsx` monta un sombreador WebGL de grano (`@paper-design/shaders-react` 0.0.72, versión fija) en crudo, rosa, mostaza y el tono del área, con la trama de tejido encima. Se detiene con movimiento reducido; sin WebGL queda el fondo CSS.
- **Dos piezas flotantes**: el menú y la mesa de trabajo son tarjetas separadas por un canal de 16 px donde se ve el fondo, cada una con bisel de luz, canto y sombra larga teñida del área.
- **Papel**: paneles y cifras con grano fino (feTurbulence) y canto inferior.
- **Bodegón del menú**: `src/ui/AreaArt.jsx`, retazos cosidos, carrete y etiqueta con el icono del área, en capas que flotan a distinta velocidad. Se oculta en pantallas angostas o bajas.

## Profundidad de tarjeta

- Cifras (`.adm-tile`), pedidos por prioridad de Bodega (`.priority-orders button`) y referencias de Bodega (`.work-warehouse .reference-tabs button`) tienen canto de papel de 4 px teñido con `--area` (`#d6cdbd` → tono del área) y bisel: luz blanca arriba, sombra suave abajo.
- Con mouse, `src/ui/TiltDepth.jsx` las inclina hasta 7° hacia el puntero: el canto se corre al lado que se aleja, la sombra viaja y un brillo del color del área sigue al cursor. Un solo oyente para toda la ventana; solo escribe variables `--tz-*` y se detiene cuando nada se mueve.
- Sin inclinación ni brillo en pantallas táctiles (`hover: none`, `pointer: coarse`) ni con `prefers-reduced-motion`; el canto fijo se mantiene.
- Idea tomada de «Card Tilt Depth» (1haim, MIT, 21st.dev), reescrita sin WebGL ni Tailwind.

Quinta pasada (2 de diciembre): objetos del taller.

- **Carga de marca** (`src/ui/TallerLoader.jsx`): primera visita de la sesión, menos de 2 s; los rayos se arman y un hilo mostaza se enrolla. Se salta con un clic y no aparece con movimiento reducido.
- **Logo 3D** (`src/ui/BrandMark3D.jsx`): los quince rayos medidos, extruidos en fieltro con brillo de tela y el degradado de marca. Sigue el puntero; al tocarlo gira y sacude la mesa. Sin WebGL queda el logo plano.
- **Mesa de corte** (`src/ui/MesaTaller.jsx`, matter-js 0.20.0 fija): tallas, botones, carretes, retazos y una cinta métrica caen sobre un tapete verde y se lanzan. Es decorativa: no toca datos. Con movimiento reducido quedan quietas.
- **Pedidos colgados** (Bodega): cada pedido por prioridad es un tiquete perforado con talón, colgado de un gancho en una barra de perchero; al aparecer se mece y se detiene.
- **Talonario** (Ventas): número de pedido en sello mono y columna perforada.
- **Sellos**: los estados Despachado e Incompleto se ven como sello de tinta; al cambiar a uno de ellos cae un sello de caucho grande (`src/ui/RubberStamp.jsx`), sin registrar nada.
- **Odómetro** (`src/ui/Odometer.jsx`): las cifras de las tarjetas giran como rodillos; el lector de pantalla lee el valor completo.
- **Avance como hilo**: la ruta de cada corte es un hilo con un nodo por estación; lo hecho va cosido en el color del área y la etapa actual late en mostaza.
- **Cinta métrica 3D** (`src/CintaMetrica3D.jsx`, Espacio comercial): cinta de modista en espiral con las fotos de estudio de CK-1210 enmarcadas; gira sola y se arrastra.

## Sexta pasada (3 dic): notas rosadas del tablero

Componentes nuevos, todos en `taller.css` bajo «Sexta pasada»:

- Pagos (`pay-box`, `client-pay`, `pay-track` con marca del 50 %, `pay-list` con anulados tachados, `void-key`).
- Llave de autorización (`auth-key`, `key-field`, `price-key`): campo de clave junto a la acción que la pide.
- Insumos por corte (`supply-plan`, `supply-pick`) y lista de chequeo de Terminación (`check-list`, `check-box`).
- Programación (`program-card` con la fecha como etiqueta oscura y costura `hilo`).
- Ficha del diseño (`design-sheet`), control de satélites (`sat-bar`), ficha de costo (`cost-grid`, `cost-result` oscuro con precio en `hilo`).
- Filtro de periodos (`period-seg`, misma forma que el menú activo) y entregas parciales (`partial-list`).
- Área Diseño: hilo `#7a3fd6` (`.work-design`), icono `IconoDiseno`, tarjetas `design-card` con etiqueta de talla `design-tag`.

## Séptima pasada (4 dic): marca Crazy Kids

La interfaz sigue el manual de marca 2025 y reemplaza el lenguaje «Taller» (puntadas, hilo mostaza, fondo crudo, logo dibujado a mano). Las secciones anteriores describen la capa visual que quedó debajo; `src/marca.css` va después de `taller.css` y manda sobre ella.

- **Paleta**: solo colores del manual. Fondo Blanco Algodón `#f4f0ed`, texto y barras Negro Profundo `#201e1f`, paneles blancos. Los secundarios (lima, verdes, lila, violetas) solo como acento o bloque. Recoloreo: los hex escritos a mano en `operations.css`, `taller.css`, `workspace.css` y `showroom.css` se llevaron a la familia de marca más cercana; los azules de acento siguen el color del área (`var(--area)`, `var(--area-text)`).
- **Colores de área** (acordados con Juan el 4 dic): Ventas Azul Enérgico `#3939ff`, Locales y Administración de locales Rosa Chicle `#fc7abe`, Corte y Producción Rojo Enérgico `#fc3838`, Bodega Verde `#37de52`, Administración Negro Profundo, Diseño Violeta Eléctrico `#7d00ff`. Cada área define `--area`, `--area-ink` (texto sobre el color: negro sobre rosa, rojo y verde, como en el manual), `--area-text` (versión legible sobre blanco), `--area-soft`, `--area-2` y `--area-3` (bloques).
- **Tipografía** (`src/marca-base.css`): Antarctica VAR para todo; títulos en ancho 150 % y peso 900 en mayúsculas, subtítulos 112–125 %. Syncopate negrita para rótulos (miga de pan, cifras, sellos, marcas de etiqueta). Archivos recortados a latín en `src/assets/fonts/*.woff2`; los `.ttf` originales no se versionan.
- **Licencia**: Antarctica (newglyph) es comercial. Tenerla instalada en Windows no cubre su uso en una web. Confirmar con la agencia de marca la licencia web antes de publicar COLOSO en internet.
- **Logo** (`src/ui/CrazyLogo.jsx`, vectores en `src/ui/logoPaths.js`): idéntico a `logo versiones.pdf`. Los trazos, el ® y el degradado se copian tal cual de la página 2 del PDF con `scripts/logo-oficial.py` (pdftocairo); nada se redibuja. Versiones del manual: símbolo Azul Enérgico con palabra negra, símbolo en degradado con palabra negra (sobre oscuro la palabra va en Blanco Algodón), todo Negro Profundo y todo Blanco Algodón. El logo no se deforma, no se rota, no se extruye en 3D y no se pinta en otros colores. Mínimos: vertical 72 × 99,8 px y horizontal 135 × 60 px con lema; por debajo, sin lema o solo símbolo. Las partículas del espacio comercial forman el símbolo con puntos muestreados del logo oficial (`src/ui/logoPuntos.js`). `ck-icon.png` y `ck-logo.png` se compararon con el vector oficial y coinciden.
- **Sistema gráfico** (`src/ui/Rayos.jsx`): estallidos de rayos rectos (sencillo o doble) y bloques planos de color. Aparecen en el fondo de cada área, la pieza al pie del menú, la carga, la entrada y el sello.
- **Entrada**: composición de bloques con estallido doble y el símbolo oficial plano (`SimboloEntrada.jsx`): aparece con rebote, flota, las capas siguen al puntero a distinta velocidad y al tocarlo late y sacude la mesa. Logo horizontal oficial junto al título. La mesa con física conserva el juego: etiquetas de talla con ojal, símbolos, estallidos, bloques y el lema «TU ONDA, TU MUNDO, TU ROPA.».
- **Lo que se conservó por servir al trabajo**: cifras tipo odómetro (cada dígito toma su ancho, Antarctica no tiene cifras tabulares), sellos de Despachado (verde) e Incompleto (rojo) ahora como estallido, pedidos colgados en Bodega, etiquetas de talla con ojal, inclinación de tarjetas con canto del color del área.
- **Encabezado**: barra Negro Profundo, símbolo en degradado, COLOSO en Syncopate, etiqueta de área como bloque de color y franja de bloques abajo. Foco en Azul Neón; dentro del encabezado, en lima.
- **Sin**: líneas punteadas decorativas, esquinas de molde, grano de papel, sombreador de fondo. Las líneas punteadas del mapa del proceso siguen porque significan «por conectar».
- **Acceso en «Entrar a COLOSO»** (pedido de Juan, 4 dic): el bloque del título es el acceso, solo con usuario y contraseña. El usuario se reconoce por su identificador o su nombre, sin importar mayúsculas ni tildes (`findUser` en `users.js`). La mesa con física queda justo debajo, a la vista.
- **Sin profundidad en menú, botones y tarjetas**: botones planos (sin canto; al presionar se encogen un poco), tarjetas sin inclinación ni canto. Al pasar el cursor marcan el borde y una franja inferior del color del área, y conservan el brillo que sigue al puntero (`TiltDepth.jsx` ya solo mueve ese brillo). El símbolo 3D de la entrada y la cinta del catálogo siguen igual.
- **Sin rueda alrededor del símbolo y nada torcido** (4 dic, noche): el símbolo de la entrada y el de la carga van solos, sin anillo de rayos ni disco; en la mesa, sin círculo blanco. Botones, estados, sellos y pedidos colgados quedan derechos: los sellos caen sin girar y los pedidos aparecen bajando, sin balancearse.


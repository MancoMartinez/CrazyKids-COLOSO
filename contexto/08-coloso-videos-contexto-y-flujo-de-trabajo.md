# COLOSO videos · contexto y flujo de trabajo

Hilo de continuidad para producir videos de COLOSO. Léelo completo antes de proponer o construir un video nuevo. Actualizado el 24 de noviembre de 2026.

## 1. Qué es y para quién

- COLOSO es el SaaS para la industria de la confección que construye Mancomen (estudio de software de Juan; logo = gato isotipo + nombre). Crazy Kids es su primer caso.
- Los videos son para redes. Hablan de COLOSO y de la industria. **No nombran a Crazy Kids**, ni a sus personas, clientes o locales.
- Juan genera la voz y la música en ElevenLabs. Claude escribe guion, storyboard, animación, efectos, sincronía, mezcla y render.

## 2. Videos ya hechos

| Video | Tema | Motor | Archivo final | Estado |
| --- | --- | --- | --- | --- |
| ColosoConecta | Las áreas conectadas por una orden | Remotion | `studio/out/coloso-conecta-final.mp4` | Aprobado |
| ColosoCorte | Un corte, de la mesa a la bodega | Remotion | `studio/out/coloso-corte-final.mp4` | Aprobado tras corregir solapes |
| ColosoCorte (HyperFrames) | Mismo tema | HyperFrames | `motion-architect/hyperframes-coloso/` | **Descartado**: "la mitad de la pantalla se pierde" |
| ColosoHilo "Un solo hilo" | Resumen-beneficio y ciclo completo, efecto GPS | Remotion + three.js | `studio/out/coloso-hilo-final.mp4` | Entregado 24 nov, 30 s |
| ColosoRecepcion "Revisas, luego pagas" | UNA función: recepción del taller satélite (aptas, promoción, corrección) y cuenta de cobro que espera. Comparativa en dos mundos | Remotion + three.js | `studio/out/coloso-recepcion-v2.mp4` | v2 con voz de Luisa y correcciones de Juan (35,7 s). Falta música |

Guion de "Un solo hilo" (voz Luisa, ElevenLabs; música "Warm Signal"):
Todo empieza con un pedido. / Lo escribes una vez… y cada área lo recibe. / Corte, taller externo, terminación: sabes en qué estación va cada corte. / Bodega empaca guiada, talla por talla. / Las tiendas piden surtido, y bodega lo despacha. / Y tú lo ves todo, junto. / Un solo hilo, de principio a fin. / Coloso. Tu confección, conectada.

Guion de "Revisas, luego pagas" (aprobado 24 nov; voz Luisa, ElevenLabs):
El taller te entrega el corte. / Sin un sistema, lo cuentas y lo pagas completo. / Y lo que venía mal… vuelve al taller ya pagado. / Con COLOSO, lo recibes talla por talla. / Aptas, al inventario. Promoción, aparte. Corrección, de vuelta al taller. / La cuenta de cobro espera hasta que vuelva la última corregida. / Sin COLOSO, pagas y luego revisas. Con COLOSO, revisas y luego pagas. / Coloso. Tu confección, conectada.

Regla de la demo que respalda ese guion (`productionModel.js`): por talla, aptas + corrección + promoción = entregadas. Las aptas entran al inventario. Promoción queda aparte y se paga normal. La cuenta de cobro solo queda "Lista para preparar cuenta" cuando no queda ninguna prenda en corrección.

## 3. Reglas de contenido (no negociables)

- Lenguaje general de la industria. Nada de notación interna: "6-8=1xt", "lona", "talonario", "madrugón".
- No inventar cifras. Datos ilustrativos marcados "Datos de ejemplo". Nunca "$" en datos ilustrativos. Juan pidió quitar "Datos de ejemplo" del cierre final (logo); se mantiene en las tarjetas intermedias.
- No afirmar: nube, multiusuario en tiempo real, costo completo por prenda, control total de talleres. COLOSO hoy es una demo local.
- El efecto GPS es una metáfora de la ruta del corte por estaciones. Nunca decir "en tiempo real" ni "ubicación". Los pines llevan nombres de estación, no direcciones.
- Logos de COLOSO y Mancomen: nunca se redibujan ni se recolorean. Solo se mueven, escalan, desvanecen o enmascaran.
- Máximo 4 o 5 palabras en pantalla por escena, aparte de subtítulos.

## 4. Herramientas y rutas

En el Mac de Juan (carpeta conectada `motion-architect`):
- `motion-architect/studio/`: estudio Remotion 4.0.533, React 19, TypeScript, lucide-react, @remotion/three + three 0.169 + @react-three/fiber 9.
- Composiciones en `studio/src/compositions/` (ColosoConecta, ColosoCorte, ColosoHilo, ColosoRecepcion), registradas en `studio/src/compositions/index.ts` con formato vertical.
- Marca: `studio/brand.json` y `studio/brands/coloso.json`. Logos en `studio/public/brand/coloso/` y `studio/public/brand/mancomen/`. Paths en `ColosoConecta/logos.ts`.
- Fuentes: Archivo (display), DM Mono, Instrument Serif itálica.
- Voces en `studio/public/vo/` (siempre se guarda el original y la versión con pausas). Música en `studio/public/music/`.
- Efectos: biblioteca en `studio/public/sfx/` (keyboard, interface, impact, casino, ui) y generados en `studio/public/sfx/gen/` (whoosh-1, whoosh-short, whoosh-long, riser, subhit, hero-hit, tape, sparks, pop). Grano en `studio/public/fx/grain-0..5.png`.
- Scripts por video en `studio/scripts/hilo/` y `studio/scripts/recepcion/`: `guion.py` (frases y TAIL), `estimar.py` (tiempos estimados sin voz), `sincronizar.py` (faster-whisper sobre la voz real → `cues.json`). En recepcion además: `pausas.py` (pausas solo en silencios, entrada de 1,2 s), `refinar.py` (corrige el inicio de la palabra que sigue a una pausa), `stills.mjs` (fotogramas sueltos con un solo bundle), `render-v1.sh` (render por tramos y pista de efectos), `rerender.sh` (tramos sueltos) y `mezclar.sh` (mezcla y master; acepta música como segundo argumento). Antecesores: `scripts/sync-vo.py`, `estimate-cues.py`.
- Skills instaladas: motion-architect (flujo intake → referencias → marca → storyboard aprobado → build → stills → preview → render), creative-architect, video-editor-architect. `mi-editor` quedó a medio configurar (Juan debe correr `npm run doctor`, `npm run instalar -- --si` y `/empezar`).
- Alternativa instalada: HyperFrames (descartada para este estilo).
- Docs: "COLOSO · Guía central" https://claude.ai/artifact/45aU6vQWT2JfNPmKwwrthd, "COLOSO · Informe técnico" https://claude.ai/artifact/YJceHCo1fPdubJMqdTwJnk (fuente de las funciones que ya existen en la demo) y el prompt para otra IA `prompt-video-coloso.md`.

Cómo trabaja Claude: construye y renderiza en una réplica del estudio en el contenedor (`/home/claude/studio`), luego sube los archivos al Mac con device_commit_files y edita `index.ts` del Mac en sitio (no lo sobrescribe). Comprueba tipos en ambos lados con `npx tsc --noEmit`. Un video de más de 25 MB se sube primero al chat (SendUserFile) y luego al Mac con su file_uuid.

Render en el contenedor: usar la entrada `studio/render-entry/recepcion.tsx`, que registra solo la composición. La entrada general `src/index.ts` carga fuentes de Google desde `src/brand/brand.ts` y el Chrome del contenedor no puede bajarlas (certificado del proxy). Las composiciones COLOSO usan fuentes locales. Para otro video, copia esa entrada y cambia la composición.

## 5. Flujo de producción

1. Propuesta: concepto, guion de 6 a 8 frases, acción visual por bloque. Esperar aprobación.
2. Build con tiempos estimados (`estimar.py`) y solo efectos; render v1 para revisar.
3. Llega la voz de ElevenLabs: medir duración y LUFS; agregar pausas solo dentro de silencios existentes (buscar el punto más silencioso entre palabras, nunca cortar palabras); entrada de 1,2 a 1,6 s para el golpe inicial.
4. `sincronizar.py` → `cues.json`. Corrección del primer ataque (whisper marca 0,0). Cuadro = round(inicio·30) − 2. Whisper adelanta la palabra que sigue a una pausa hasta el inicio del silencio: corregir con `refinar.py` (primer ataque sobre −38 dBFS) y, si hace falta, un ajuste manual medido sobre la energía (pasó con el segundo "Con").
5. Ajustar la duración a la música (en "Un solo hilo" se fijó en 901 cuadros = largo de la canción, TAIL 2,8 s).
6. Revisar fotogramas clave y hoja de contactos a 2 fps con marca de tiempo. Corregir solapes. Repetir.
7. Render final y mezcla con ffmpeg (sección 7). Subir al Mac y enviar al chat.

## 6. Estilo visual aprendido (referencias Amazon "From A to Z" y Duolingo)

- Una línea de luz continua hace todo el trabajo y se dibuja con UNA función compartida (`Hilo` en `ColosoHilo/fx.tsx`: halo, medio, núcleo y cabeza caliente).
- Golpe de entrada a ~0,2 s con sacudida, destello, chispas y sub-golpe.
- Una sola toma sin cortes duros; cámara siempre a la deriva; resplandor que respira; grano y viñeta.
- Objetos reales con bisel, sombra que crece y cinta. Cada movimiento tiene un sonido.
- Curvas: entrada ease-out bezier(0.23,1,0.32,1), inOut bezier(0.77,0,0.175,1), salidas ease-in más cortas. Nunca escala desde 0 (mínimo 0,9). Una cosa grande moviéndose a la vez.
- Colores: fondo #0A0C1A, superficie #151933, texto #F2F3F8, apagado #8F96B5, acento #7B6BFF, lila #D9D3FF, iris #523AF0, ámbar #F5B841, alerta #FF6B6B, ok #3DDC97.
- Zonas verticales (1080×1920): 0–269 nada importante; titulares 296–470; escenario 520–1340; subtítulos 1380–1500; nada importante bajo 1536.

## 6b. Referencias de técnica: TikToks de rikibosso (analizados el 24 nov)

Cuatro piezas (Spotify, Strava, Walmart, Ferrari contra Lamborghini). Se toma técnica, no contenido:
- Logo que se arma desde una línea con cabeza brillante y golpe de relleno. El nombre sale del símbolo con desenfoque horizontal en unos 0,5 s.
- Morph de texto a raya de luz (3 a 4 cuadros), luego píldora, punto y símbolo (Spotify 11,4–15,3 s).
- Latigazos con desenfoque direccional de 0,2 a 0,25 s, uno cada 1,5 a 2 s, cada uno con whoosh.
- Esqueleto que se llena, checks fila por fila y barras escalonadas con el dato clave en color (Strava).
- Estelas de luz de un color por caso y píldoras de estado (Walmart).
- Dos mundos con código de color y cierre con la misma frase en ambos; sello que golpea con rebote; contadores que llegan a su meta (Ferrari).
- Firma final: punto, línea y firma. Ritmo: cada frase de voz trae un cambio visual; frases de 1,5 a 3 s.

Aplicado en ColosoRecepcion (`ColosoRecepcion/fx.tsx`): `DirBlur` y `dirFilter` (filtro SVG de desenfoque direccional, solo cuando el valor es mayor que 0), `whipIn` y `whipOut` de 7 cuadros, `Stamp`, `Roll` (número rodante), `Trail` y `DashedPath`. Paleta de dos mundos: papel #EDE6D6 con tinta #2B2A33 y sello #D9473F, aurora cálida (ámbar, coral, iris bajo); vidrio iris con aurora fría (iris, violeta #B04CFF, cian #3DD6F5, menta). Telas de la pila 3D inspiradas en ropa infantil: #4A6FA5, #F08A7E, #E8B54A, #7FD1B9, #B9A7F5, #EFE6D2, #F2A7C3.

## 6c. Correcciones de Juan sobre el v1 de "Revisas, luego pagas" (24 nov)

Lo que pidió y cómo quedó resuelto (aplica a los próximos videos):
- **Fondo vivo, no estático**: aurora de cuatro manchas de color por mundo que se mueven y se cruzan (`Env` en `ColosoRecepcion/env.tsx`). El fondo puede salir del #0A0C1A plano: degradado vertical azul noche con manchas de color.
- **Profundidad e iluminación**: piso de neón en perspectiva bajo el horizonte (y 1196) con rieles que fugan y travesaños que avanzan, línea de horizonte de neón, haces de luz desde arriba, partículas en dos planos (atrás nítidas, adelante bokeh), reflejo de las tarjetas en el piso (`reflect()` con -webkit-box-reflect), vidrio con borde superior iluminado y brillo de color (`glassLight`) y barridos especulares (`Sheen`).
- **Zooms y alejamientos entre partes**: cámara con keyframes de escala y punto de foco (`camera.ts`): empujes al dato clave (sello, checks, carril de corrección, LISTA) y alejamientos para revelar cada parte. Los titulares van dentro de `Pinned`, que deshace el zoom para que nunca se corten.
- **Neón más notorio**: estelas de cuatro capas (halo ancho, cuerpo de color, línea de color y núcleo blanco) y líneas punteadas con brillo.
- **Parte inferior aprovechada**: piso de neón, reflejos y subtítulos sincronizados palabra por palabra (frases de hasta 5 palabras, la activa encendida) en y 1404.

## 7. Audio

- Voz a −16 LUFS (ganancia en float, limitador suave, sin recortar).
- Música bajo la voz con sidechaincompress (base −9 dB, threshold 0.03, ratio 2.5) para quedar 12 dB o más por debajo en cada frase; medir frase por frase con ebur128.
- Efectos como pista aparte: render de Remotion con `--codec=wav --props='{"stem":"sfx"}'`, unos −25 LUFS.
- Master −14 LUFS, pico −1,5 dBTP (loudnorm en dos pasadas). AAC 192 kbps, 48 kHz. Poner un limitador suave antes del loudnorm lineal y pedir TP −2 para que el AAC quede bajo −1,5 (en recepcion v2: −14,6 LUFS, −1,7 dBTP).

## 8. Render

- 3D: `--gl=swangle`. Renderizar por tramos de 150 cuadros con `--muted` (el contenedor corta procesos de más de 10 min) y unir con ffmpeg concat.
- El contenedor tiene 2 núcleos. Evitar filtros SVG de desenfoque y `filter: blur` sobre capas de pantalla completa (un tramo pasó de 4 a más de 10 min). Dibujar el brillo del neón con trazos anchos de baja opacidad en vez de filtros. Con eso, ColosoRecepcion v2 tarda unos 4 a 6 min por tramo.
- Nunca dejar `filter: blur(0px)` ni giros en capas grandes: el renderizador recorta zonas en blanco. Usar el helper `bl()`. El piso en perspectiva se dibuja en SVG 2D, no con un plano girado.
- Cámara del mapa: alejada lo suficiente para leer la ciudad (≈40–50 unidades), luces altas, etiquetas de pines dentro de x 250–830.

## 9. Lista anti-solapes

- Los titulares nunca se solapan. En un titular que rueda de palabra en palabra, la saliente termina antes de que entre la siguiente.
- Los titulares no se cortan con los zooms de cámara (`Pinned`).
- Nada se mueve sobre etiquetas de texto (las prendas que vuelven entran por el ícono, no por el rótulo).
- Las tarjetas auxiliares salen antes de que llegue la siguiente escena.
- El mapa (o la escena anterior) desaparece por completo antes del logo o de la siguiente escena.
- Subtítulos fuera antes de los alejamientos. 320 px entre cajas apiladas.
- Etiquetas sobre líneas: con placa de fondo oscura.

## 10. Preferencias de Juan

- Respuestas concisas y estructuradas. Si un texto es para pegar, el bloque completo en el chat además del archivo.
- Sin "Sin embargo" ni conectores de relleno; modo imperativo; sin "robusto/escalable/eficiente" sin justificación; sin rayas largas; negritas solo para lo crítico.
- Prefiere que se le pregunte antes de decisiones de negocio.
- Cada video es un proyecto propio de código, diseño e inspiración, fiel en técnica a las referencias que entrega.
- Quiere videos llamativos: fondo que se mueve, luz, profundidad, neón y cámara con zooms. Nada de fondo plano ni la parte inferior vacía.

## Cómo usar este hilo en un chat nuevo

Pega al inicio: "Lee el doc del proyecto "COLOSO videos - contexto y flujo de trabajo" y sigue ese flujo. Nuevo video: [tema] con estas directrices: [lista]." Al cerrar cada video, pide "actualiza el hilo de videos" para que se agregue lo aprendido.

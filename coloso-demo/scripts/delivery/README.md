# Crazy Kids · Entrega audiovisual
Fuentes: captura de interfaz (capture.mjs), animación y música original
(film.py), documentos (documents.py y manual-content.json), exportación
PDF (print.mjs), página de inicio (package.mjs).

Desde la raíz del proyecto:
1. npm run build y preview local en 5274.
2. node scripts/delivery/capture.mjs
3. Ejecutar film.py con Python que disponga de Pillow y numpy.
4. Ejecutar documents.py y node scripts/delivery/print.mjs.
5. npm run single; node scripts/delivery/package.mjs.
6. node scripts/delivery/verify.mjs.

El video es 1920×1080, H.264/AAC, 60 fps, 30 segundos; no contiene voz.
Música sintetizada sin grabaciones ni muestras externas.
Las capturas usan un contexto de navegador aislado; no leen los datos guardados
del usuario. El paquete entregable no incluye HTML maestros con rutas locales.

Verificación: 28 pruebas del modelo, cuatro recorridos operativos de navegador,
reproducción local del MP4, demo autónoma, sonido, movimiento reducido,
ancho móvil, diez páginas de manual y seis de guía.

Versión revisada: record-tour.mjs graba un pedido real en un navegador aislado. film-tour.py lo compone con cámara guiada a 60 fps en 30 segundos; conserva la música original. Ejecutar ambos antes de package.mjs y verify.mjs.

Recorrido explicado (4 noviembre): record-complete.mjs → film-complete.py → package.mjs → package-complete.mjs → verify-complete.mjs. Video 175 segundos, Full HD 60 fps; 32 capítulos, 13 comprobaciones durante captura. Auditoría de notas: docs/verificacion-22-octubre.md y Verificacion-22-octubre.pdf. 28 pruebas del modelo y production-browser aprobadas. El video de 30 segundos se conserva como versión breve, mencionada en la guía anterior.

Recorrido de noviembre (10 nov): scripts/delivery/noviembre. record.py graba el recorrido sobre dist-single/index.html con avisos y cursor (Playwright para Python y Chrome); la conversión a MP4 usa ffmpeg (libx264, 30 fps). guide.py genera la guía del presentador por sección con recursos embebidos y print.py la exporta a PDF comprobando que el contenido no se solape. Video: 4 min 06 s, 1440×900, 36 pasos, 4 comprobaciones, sin sonido. La página output/Crazy-Kids/index.html apunta al video nuevo; el video del 4 de noviembre y la verificación del 22 de octubre quedan como material anterior. El ZIP de entrega no se regeneró.

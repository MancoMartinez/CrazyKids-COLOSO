# Videos para redes · COLOSO (23 nov 2026)

La fuente única para contenido y diseño de COLOSO es la guía central: https://claude.ai/artifact/45aU6vQWT2JfNPmKwwrthd (reemplaza al PDF "Contexto completo para contenido de video").

Hay dos motores instalados en `~/motion-architect`, y Juan elige cuál usar para cada video:
- Motion Architect (Remotion, React): `studio/`.
- HyperFrames (HTML + GSAP, de HeyGen): `hyperframes-coloso/`.

## Video 1 · Tu confección, conectada (Motion Architect)
- Guion grabado con la voz Luisa de ElevenLabs: el pedido que se escribe tres veces, los talleres externos, COLOSO como núcleo, las cuatro áreas, "Cada quien ve lo suyo" y "Tu confección, conectada".
- Final: `studio/out/coloso-conecta-final.mp4` (32 s, -14 LUFS). Composición `ColosoConecta`. Marca en `studio/brand.json`; logos en `studio/public/brand/`.
- Lo que falló en el primer intento y no debe repetirse: cifras inventadas, notación interna "6-8=1xt", "lonas" y "talonario", y la promesa de control completo de talleres.

## Video 2 · Cada corte, en su estación (HyperFrames)
- Historia A elegida por Juan entre tres (`hyperframes-coloso/STORYLINES.md`). Especificación en `SPEC.md`.
- Mundo: plano de planta del taller. El corte recorre trazo, bordado, taller externo y terminación con un tiquete de COLOSO, y bodega separa aptas, para corregir y promoción.
- v1 sin voz: `hyperframes-coloso/renders/coloso-corte-v1.mp4` (31,6 s). Tiempos estimados.
- Para terminarlo: voz en `assets/vo/coloso-corte-vo.mp3`, luego `python3 scripts/sincronizar.py`, `python3 scripts/construir.py` y `npx hyperframes render`.
- Guion de voz:
  ¿En qué va el corte?
  En confección, esa pregunta se hace todos los días.
  Con Coloso, cada corte tiene su ruta.
  Trazo, bordado, taller externo, terminación.
  En cada estación se ve quién lo tiene y desde cuándo espera.
  Y cuando llega a bodega, las prendas se separan: aptas, para corregir y de promoción.
  Solo las aptas se venden.
  Coloso. Cada corte, en su estación.

## mi-editor
Logos registrados en `biblioteca/`. Falta correr `/empezar` en Claude Code.

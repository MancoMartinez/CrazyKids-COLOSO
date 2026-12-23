# CrazyKids-COLOSO

Plataforma interna y de ventas para Crazy Kids (ropa infantil). COLOSO es el nombre del software. Corre como demo en un navegador o con servidor, base de datos y usuarios propios (`coloso-demo/SERVIDOR.md`).

## Contenido

| Carpeta | Qué es |
| --- | --- |
| `coloso-demo/` | La demo de COLOSO (antes `crazykids-astra`): Ventas, Bodega, Corte y Producción, Locales y Administración. Vite + React. Incluye `DESIGN.md`, `PRODUCT.md`, pruebas, scripts de entrega y `entregables/` con los PDF de manual y guía. |
| `coloso-continuo/` | Demo interactiva "Crazy Kids Conectado" con escena 3D (antes `crazykids-continuo`). |
| `coloso-deck/` | Presentación de negocio para la dirección (antes `crazykids-deck`). |
| `crazykids-bot/` | Bot de WhatsApp que captura leads (FastAPI). Sin `.env` ni bases de datos. |
| `contexto/` | Instrucciones y documentos del proyecto en Claude: decisiones, reuniones, preguntas abiertas y flujo de videos. Léelos en orden numérico. |
| `documentos-previos/` | Propuestas, diagramas y resúmenes anteriores a COLOSO. |

## Correr la demo

```sh
cd coloso-demo
npm install
npm run dev      # http://127.0.0.1:5274
npm test         # pruebas del modelo
npm run single   # un solo index.html en dist-single/
```

## Correr con servidor (varios usuarios)

```sh
cd coloso-demo
npm install
npm run servidor:web
npm run servidor:cuentas   # muestra las contraseñas temporales una sola vez
npm run servidor           # http://127.0.0.1:5280
```

Usuarios de demostración y clave: ver `contexto/04-reunion-12-nov-2026-respuestas-y-pendientes.md`.

## Qué no está aquí

- Videos y audio pesados (`.mp4`, `.webm`, `.wav`, `.zip`). Se regeneran con `coloso-demo/scripts/delivery/`.
- `node_modules`, builds y archivos temporales.
- Credenciales, `.env` y bases de leads del bot.
- El estudio de videos (Remotion) vive aparte, fuera de este repo.

## Antes de compartir el repo

`coloso-demo/src/data/real2026.js` y `coloso-demo/docs/reuniones/` contienen datos reales de Crazy Kids (cortes, satélites, tarifas, transcripción de reunión). Mantén el repo privado.

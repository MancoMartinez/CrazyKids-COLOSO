# COLOSO · instrucciones para Claude Code

COLOSO es el software interno de Crazy Kids (ropa infantil). Esta carpeta tiene dos formas de correr con las mismas pantallas y reglas:

- **Demo** (`npm run dev`): React + Vite, sin servidor, con el estado en el navegador (localStorage).
- **Con servidor** (`npm run servidor`): varios usuarios, base de datos PostgreSQL y contraseñas propias. Ver `SERVIDOR.md`.

No presentes la versión con servidor como publicada hasta comprobar que está desplegada.

## Reglas del negocio

- Mantén separadas Ventas, Bodega y Corte y Producción. Se conectan por órdenes, cortes y etapas, sin mezclar tareas.
- Conserva los términos acordados: «orden de pedido» en Ventas, estado «Incompleto», sección propia de Corte y Producción.
- No inventes reglas comerciales, de inventario ni de pago. Si falta una decisión que cambie el comportamiento del negocio, pregunta antes.
- Todo dato ficticio lleva «· ejemplo». El repositorio tiene datos reales: es privado.
- Los cambios de diseño solo cambian la apariencia. No toques modelos, cálculos ni flujos al rediseñar.

## Comandos

- `npm run dev`: servidor local en http://127.0.0.1:5274/#/demo/operations
- `npm test`: pruebas de los modelos (deben pasar las 71)
- `npm run test:servidor`: pruebas del servidor (deben pasar las 18)
- `npm run audit`: código sin uso (knip) y reglas de arquitectura (dependency-cruiser)
- `npm run format`: Prettier sobre src y tests
- `npm run single`: compila un solo archivo en `dist-single/index.html`

Usuarios de la demo (clave 1234): Adiela (Ventas), Paola (Bodega), Producción (Corte y Producción), Gran San 2281 (Local), Johana (Administración de locales), Martha (Administración).

## Servidor

- Las reglas del negocio viven solo en `src/*Model.js`. El servidor las importa desde `server/dominio/reglas.js`: no las copies.
- Capas: `http` → `aplicacion` → `dominio` e `infra`. `npm run audit:arquitectura` lo comprueba.
- Todo dato nuevo que tenga dinero o sea reservado se filtra en `server/aplicacion/vista.js` y se agrega a `server/pruebas/privacidad.test.js`.
- Nada que importe modelos, usuarios o datos entra en `src/servidor/Acceso.jsx`: es la única página pública.
- `src/data/real2026.js` no entra en la web con servidor ni en la imagen de Docker.

## Sistema visual «Taller»

- Capa de diseño: `src/taller.css`, después de `src/operations.css`. Documentación: `DESIGN.md`.
- Logo: `src/ui/BrandMark.jsx` (geometría en `src/original/data/marca.js`). No lo redibujes a mano.
- Iconos propios: `src/ui/icons.jsx` (trazo 1,7 sobre 24, detalle en `--ic-accent`). No mezcles otra familia en los menús.
- Tres planos: fondo `#e8dfd0`, ventana `#f8f5ef`, paneles `#ffffff` con borde `#d6cdbd`. Encabezado en tinta `#141a33`.
- Hilo por área (`--area`): Ventas `#523af0`, Locales `#b8286f`, Administración de locales `#3939ff`, Bodega `#9a5b00`, Corte y Producción `#0e7a6e`, Administración `#141a33`.
- Tipografía: títulos y cifras en Bricolage Grotesque, cuerpo en Archivo, etiquetas en DM Mono mayúscula.
- Bodega se usa en pantalla táctil: controles de 48 px o más, cantidades grandes y pasos guiados.
- Texto con contraste 4,5:1 como mínimo. Respeta `prefers-reduced-motion`.

## Cómo usar los MCP de este proyecto

- **chrome-devtools y playwright**: verifica cada cambio visual en el navegador antes de darlo por terminado. Revisa 1440, 915 y 390 px de ancho, entra con el usuario del área afectada, y reporta errores de consola, contraste, desbordes y elementos que se monten unos sobre otros.
- **21st**: buscar es gratis y sin límite. Traer código (`get_component`) cuesta, y el plan gratuito permite 2 al día: pregunta antes de traer uno. Usa lo que traigas como referencia y reescríbelo con los colores, las puntadas, la tipografía y los iconos de Taller. No agregues shadcn, Tailwind en componentes ni otras librerías de interfaz. La generación con IA está desactivada en este plan.
- **knip**: confirma que algo no se usa antes de borrarlo.
- No corras `21st review --fix`. Usa `21st review src` solo para reportar.

## Al terminar una tarea

Explica brevemente qué cambió, cómo lo comprobaste (tests, auditoría y capturas) y qué queda pendiente.

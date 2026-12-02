# Auditoría de COLOSO · 2 de diciembre de 2026

Solo lectura: no se borró ni se cambió código. Se midió sobre una copia de `coloso-demo` con Knip 5, dependency-cruiser 18 y la cobertura de `node --test`.
Repetir con `npm run audit`.

## 1. Qué se usa realmente

La app tiene tres mundos que cargan juntos desde `main.jsx`:

| Mundo | Entrada | Archivos | Peso | Estado |
| --- | --- | --- | --- | --- |
| COLOSO (operación interna) | `Operations.jsx` | 34 | 937 KB (511 KB son datos reales de `data/real2026.js`) | En uso. Es el producto. |
| Demo comercial (WhatsApp, catálogo, recorrido) | `Demo.jsx` | 15 | 125 KB | En uso parcial: el recorrido de COLOSO la muestra como «Canal comercial», todavía simulado. |
| Propuesta «Crazy Kids Conectado» y escena 3D | `App.jsx`, `Cinema.jsx`, `Scene.jsx`, `Proposal.jsx`, `src/original/` | 19 | 225 KB | Juan la dio por descartada el 24 nov. Sigue cargando en cada visita. |

Sin uso en ningún mundo (Knip y dependency-cruiser coinciden):
- `src/original/componentes/Cruce.jsx`, `Fuente.jsx`, `src/original/data/fuentes.js`, `src/original/escena/Escena.jsx`.
- `archive-v1/` (copia vieja de `App.jsx` y `Proposal.jsx`).
- Dependencias: `@fontsource-variable/fraunces`, `@fontsource-variable/manrope`, `@fontsource/instrument-serif`. `tailwindcss` sí se usa (lo importa `cinema.css`), aunque Knip lo marca.
- 16 exportaciones que nadie importa (detalle con `npm run audit:sin-uso`). La mayoría solo se usan dentro de su archivo.

Fuera de `coloso-demo`, `coloso-continuo/`, `coloso-deck/` y `documentos-previos/` son material anterior a COLOSO.

## 2. Pruebas

- 55 pruebas pasan. Cubren las reglas del negocio: 98 % de líneas y 89 % de ramas en los modelos (`operationsModel`, `retailModel`, `productionModel`, `model`, `clientFormats`).
- Las 33 pantallas `.jsx` no tienen pruebas automáticas. Solo se revisan con los recorridos de Playwright (`tests/*.mjs`), que no corren en `npm test` y no se han verificado contra la versión actual.
- Sin prueba: `processLayout.js` (mapa), `pdfReader.js`, `store.js`, `sound.js`.

## 3. Arquitectura

Lo que está bien (0 errores en las reglas):
- Los modelos no importan pantallas: las reglas del negocio se prueban sin navegador.
- COLOSO no depende de la propuesta ni de la escena 3D.
- Bodega y Producción no importan precios, listas ni la toma de pedidos.

Lo que hay que corregir (16 avisos):
- **11 ciclos de importación.** Cada área importa `Operations.jsx` para usar `PageHead`, `Back`, `Empty` y `Status`, y `Operations.jsx` importa cada área. Solución: mover esos componentes compartidos a `src/ui/` y que `Operations.jsx` solo arme las rutas.
- **Bodega depende de `Production.jsx`** para «Cortes terminados». La recepción de cortes es de Bodega: debe vivir en su propio módulo.
- **`OperationsDocuments.jsx`** junta documentos de Ventas, Bodega y Producción en un solo archivo.
- **`model.js`** encadena los reductores de la demo comercial y de COLOSO; mezcla los dos mundos.

## 4. Código limpio

- Líneas de hasta 3.365 caracteres en las pantallas (`Production.jsx`, `Operations.jsx`, `OperationsSales.jsx`, `ReferencePacking.jsx`) y de 6.584 en `operations.css`. Son ilegibles en una revisión. Formatear con Prettier es el primer paso, en un commit aparte que no cambia comportamiento.
- Archivos grandes: `Retail.jsx` (37 KB, nueve pantallas), `Production.jsx` (33 KB), `Demo.jsx` (41 KB). Partir por pantalla.
- `data/real2026.js` es una sola línea de 521.446 caracteres. Debe ser un `.json`.
- CSS global: `styles.css`, `workspace.css`, `product.css`, `cinema.css` e `ivory.css` cargan en toda la app aunque COLOSO usa casi solo `operations.css` (234 de 248 clases). Sus clases genéricas (`.button`, `.primary`, `.tag`, `.active`) pueden pisar estilos de COLOSO.

## 5. Orden propuesto

1. Retirar lo que no se usa: los 4 archivos de `src/original`, `archive-v1/` y las 3 fuentes sin uso.
2. Decidir si la propuesta 3D sale de la app. Si sale: `App.jsx`, `Cinema.jsx`, `Scene.jsx`, `Proposal.jsx`, `ParticleTransition.jsx`, `content.js`, `cinema.css`, `ivory.css` y el resto de `src/original`.
3. Formatear con Prettier, en un commit solo de formato.
4. Sacar `src/ui/` y cortar los ciclos. Mover «Cortes terminados» a Bodega.
5. Volver `real2026.js` a JSON y separar `model.js` por mundo.
6. Una prueba de humo por área con Playwright dentro de `npm test`.

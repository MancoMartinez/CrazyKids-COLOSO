# COLOSO · Presentación comercial

Presentación para reuniones de venta con fábricas de confección. Es una app
local en React + Vite con el mismo stack de COLOSO: three.js (campo de
partículas con bloom), framer-motion, zustand y tipografías Archivo e Inter.
No muestra marca ni datos de Crazy Kids; los datos de pantalla son de ejemplo.

## Correr

```sh
npm install --legacy-peer-deps   # la primera vez
npm run dev      # http://127.0.0.1:5276
npm run single   # deja dist-single/index.html, abre sin servidor ni internet
```

## Manejo en la reunión

| Tecla | Qué hace |
|---|---|
| `→` `espacio` clic | Avanza (algunas escenas tienen pasos, marcados con puntos abajo a la derecha) |
| `←` | Vuelve |
| `F` | Pantalla completa |
| `N` | Muestra el guion encima de la diapositiva |
| `P` | Abre el guion en otra ventana, sincronizado, con reloj: proyecta una y lee la otra |

`#7` al final de la dirección abre en la diapositiva 7.
`?warp` acelera las partículas; sirve solo para revisar cuadros en un equipo sin GPU.

## Dónde se edita

- `src/slides/escenas.jsx`: textos de cada escena y el guion (`notas`).
- `src/field/formations.js`: la forma que toman las partículas en cada escena.
- `src/styles.css`: colores y tipografía.

Pendiente antes de usarla: el nombre de la empresa en la portada y las dos
fechas del cierre (están entre corchetes).

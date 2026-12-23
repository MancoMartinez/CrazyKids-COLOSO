# COLOSO con servidor

Varias personas trabajan a la vez sobre la misma información. Ventas envía una orden y Bodega la ve en su pantalla sin recargar.

El ambiente de pruebas usa **datos de ejemplo**. Los datos reales todavía no se cargan.

## Correr en tu PC

```powershell
npm install
npm run servidor:web
npm run servidor:cuentas
npm run servidor
```

Abre http://127.0.0.1:5280. `servidor:cuentas` muestra una sola vez las contraseñas temporales y la llave de Martha: guárdalas. Cada persona crea su contraseña al entrar.

No necesitas instalar PostgreSQL: los datos quedan en la carpeta `.coloso-datos`. Para empezar de cero, detén el servidor y borra esa carpeta.

Para probar con dos personas, abre una ventana normal y otra de incógnito.

Si cambias algo en `src/`, repite `npm run servidor:web`.

### Probar desde el celular o la tablet en la misma red

```powershell
$env:COLOSO_HOST = "0.0.0.0"; npm run servidor
```

Abre `http://IP-DE-TU-PC:5280` en el otro equipo. Úsalo solo en una red de confianza: sin HTTPS, las contraseñas viajan sin cifrar.

## Publicar el ambiente de pruebas en fly.io

Desde `coloso-demo`, con `flyctl` instalado:

```powershell
fly auth login
fly apps create coloso-pruebas
fly mpg create
fly mpg attach ID-DEL-CLUSTER -a coloso-pruebas
fly deploy --ha=false
fly ssh console -a coloso-pruebas -C "node --conditions=coloso-servidor /app/server/cuentas.js"
```

- `fly mpg create` pregunta nombre, plan y región. Usa `iad`, la misma de `fly.toml`.
- `fly mpg attach` guarda la conexión como secreto `DATABASE_URL`. No la escribas en ningún archivo.
- `--ha=false` crea una sola máquina. Los avisos en vivo viven en su memoria: con dos, una persona no vería al instante lo que hace otra. No ejecutes `fly scale count 2`.
- Si el nombre `coloso-pruebas` está tomado, cámbialo en `fly.toml` y en los comandos.

Publicar un cambio: `fly deploy --ha=false`. Ver errores: `fly logs -a coloso-pruebas`.

## Usuarios

Son los 13 de `src/users.js`. Martha entrega contraseñas nuevas en Administración → Permisos. Si es Martha quien la olvida:

```powershell
npm run servidor:cuentas -- martha
```

En fly.io, agrega ` martha` al final del comando de `fly ssh console`.

## Cómo funciona

```
navegador ──acción──▶ http ──▶ aplicacion ──▶ dominio (src/*Model.js)
    ▲                              │
    └── solo lo que su área ve ────┴──▶ infra (PostgreSQL)
```

| Carpeta | Qué hace |
| --- | --- |
| `server/http` | Rutas, sesión por cookie, avisos en vivo y entrega de la web |
| `server/aplicacion` | `operacion.js` aplica acciones en orden; `cuentas.js` maneja contraseñas y la llave; `vista.js` decide qué recibe cada área |
| `server/dominio` | Puerta a las reglas del negocio, las mismas de la demo |
| `server/infra` | Base de datos, cifrado y límite de intentos |
| `src/servidor` | La parte del navegador: acceso, conexión y cola de cambios |

- **Permisos.** El área y el usuario salen de la sesión, nunca de lo que mande el navegador. Lo que un área no debe ver no sale del servidor.
- **Dos personas a la vez.** Las acciones entran en fila. Si alguien se adelantó, la segunda se rechaza y la pantalla lo dice.
- **Sin internet.** Los cambios esperan en la ventana abierta y se envían al volver. Si se cierra la ventana antes, se pierden: el navegador avisa.
- **Historial.** La tabla `movimientos` guarda cada cambio con usuario, fecha y datos.
- **Copias.** La tabla `copias` guarda el estado de cada día durante 30 días. Vive en la misma base: no reemplaza los respaldos de fly.io.
- **Contraseñas.** Se guardan cifradas con scrypt. Seis fallos bloquean 15 minutos; la llave de Martha, cinco.

## Pruebas

```powershell
npm test
npm run test:servidor
npm run test:servidor:navegador
```

La última abre dos navegadores y necesita Google Chrome y la web compilada.

## Límites de esta etapa

- La operación se guarda como un documento, no en tablas por pedido o por corte. Alcanza para el piloto; los reportes en SQL y los años de historia piden separarlo.
- Ventas solo puede pedir las 7 referencias del catálogo de la demo (`catalog` en `src/operationsModel.js`). Conéctalo a Artículos y precios antes de usar pedidos reales.
- La orden siempre queda a nombre de Adiela y los usuarios de Bodega comparten la cuenta de Paola.

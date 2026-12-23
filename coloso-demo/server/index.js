// Arranca COLOSO con servidor. Uso local: npm run servidor
import { armar, carpetaWeb, conexion } from './coloso.js';
import { crearApp } from './http/app.js';

const enFly = !!process.env.FLY_APP_NAME;
if (enFly && !process.env.DATABASE_URL)
  throw new Error('Falta DATABASE_URL. Conecta la base de datos a la aplicación.');

const partes = await armar(conexion());
const app = await crearApp({ ...partes, carpetaWeb, seguro: enFly, registro: true });
const host = enFly ? '0.0.0.0' : process.env.COLOSO_HOST || '127.0.0.1',
  port = Number(process.env.PORT) || 5280;
await app.listen({ host, port });
console.log(`COLOSO listo en http://${host}:${port}`);
if ((await partes.cuentas.listar()).every((c) => !c.creada))
  console.log('Todavía no hay usuarios. Detén el servidor y ejecuta: npm run servidor:cuentas');

let cerrando = false;
for (const senal of ['SIGINT', 'SIGTERM'])
  process.on(senal, async () => {
    if (cerrando) return;
    cerrando = true;
    await app.close();
    await partes.db.cerrar();
    process.exit(0);
  });

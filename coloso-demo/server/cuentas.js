// Crea las cuentas que falten con contraseñas temporales, o da una nueva a un usuario.
//   npm run servidor:cuentas              crea las que falten y la llave de Martha
//   npm run servidor:cuentas -- martha    contraseña temporal nueva para ese usuario
// Con la base embebida, detén el servidor antes: solo un programa puede abrirla a la vez.
import { armar, conexion } from './coloso.js';
import { findUser } from './dominio/reglas.js';

const { cuentas, db } = await armar(conexion());
const nombre = process.argv.slice(2).join(' ');
if (nombre) {
  const u = findUser(nombre);
  if (u) console.log(`${u.name} · usuario: ${u.id} · contraseña temporal: ${await cuentas.restablecer(u.id)}`);
  else {
    console.error(`No existe el usuario «${nombre}».`);
    process.exitCode = 1;
  }
} else {
  const { nuevas, llave } = await cuentas.crearFaltantes();
  if (nuevas.length) {
    console.log('Guarda estas contraseñas ahora: no se vuelven a mostrar. Cada persona la cambia al entrar.\n');
    console.table(nuevas.map((n) => ({ Usuario: n.id, Nombre: n.nombre, 'Contraseña temporal': n.clave })));
  } else console.log('Todas las cuentas ya existen.');
  if (llave) console.log(`\nLlave de autorización de Martha: ${llave}\nMartha la cambia en Administración → Permisos.`);
}
await db.cerrar();

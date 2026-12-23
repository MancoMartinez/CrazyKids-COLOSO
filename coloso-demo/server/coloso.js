// Arma el servidor: une base de datos, reglas y servicios. Es el único archivo que conoce todas las piezas.
import { fileURLToPath } from 'node:url';
import * as reglas from './dominio/reglas.js';
import { abrirBase } from './infra/baseDatos.js';
import { RepositorioCuentas, RepositorioOperacion } from './infra/repositorio.js';
import { ServicioCuentas } from './aplicacion/cuentas.js';
import { ServicioOperacion } from './aplicacion/operacion.js';

const ruta = (p) => fileURLToPath(new URL(p, import.meta.url));
export const carpetaWeb = ruta('../dist-servidor');
export const conexion = () => ({
  url: process.env.DATABASE_URL,
  carpeta: process.env.COLOSO_CARPETA || ruta('../.coloso-datos'),
});

export async function armar(opciones) {
  const db = await abrirBase(opciones),
    cuentas = new ServicioCuentas({ repositorio: new RepositorioCuentas(db), usuarios: reglas }),
    operacion = new ServicioOperacion({ repositorio: new RepositorioOperacion(db), reglas, cuentas });
  await operacion.iniciar();
  return { db, cuentas, operacion, referencia: reglas.referencia };
}

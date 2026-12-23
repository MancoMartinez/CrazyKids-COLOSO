import { randomUUID } from 'node:crypto';
import { armar } from '../coloso.js';
import { userById } from '../dominio/reglas.js';

// Con PRUEBA_DATABASE_URL corre contra PostgreSQL; sin ella, contra la base embebida en memoria.
export async function nuevo() {
  const url = process.env.PRUEBA_DATABASE_URL,
    partes = await armar({ url });
  if (url) {
    await partes.db.ejecutar('TRUNCATE estado, movimientos, borradores, copias, sesiones, cuentas, secretos');
    await partes.operacion.iniciar();
  }
  const hacer = (id, kind, datos = {}, accion = randomUUID()) =>
    partes.operacion.ejecutar(userById(id), { id: accion, kind, datos });
  const ver = async (id) => (await partes.operacion.estadoPara(userById(id))).operaciones;
  return { ...partes, hacer, ver };
}
export const borrador = (ops, cambios = {}) => ({
  ...ops.draft,
  client: 'Cliente de prueba',
  city: 'Bogotá',
  address: 'Calle 1',
  ...cambios,
  lines: ops.draft.lines.map((l) => ({ ...l, quantities: { ...l.quantities, 6: 1, 8: 1 } })),
});
export async function pedido(s, cliente) {
  await s.hacer('adiela', 'DRAFT', { draft: borrador(await s.ver('adiela'), { client: cliente }) });
  const r = await s.hacer('adiela', 'SUBMIT');
  return { r, id: (await s.ver('adiela')).orders.find((o) => o.client === cliente)?.id };
}

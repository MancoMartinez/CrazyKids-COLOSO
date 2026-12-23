import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevo, borrador } from './apoyo.js';
import { ClienteColoso } from '../../src/servidor/cliente.js';
import { operationsReducer, userById } from '../dominio/reglas.js';

class SinRed extends Error {}
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
async function hasta(f) {
  for (let i = 0; i < 400; i++) {
    if (f()) return;
    await pausa(10);
  }
  assert.fail('no llegó a tiempo');
}
// Un equipo conectado: el mismo cliente del navegador, hablando con el servicio sin pasar por HTTP.
async function equipo(s, id, red = {}) {
  const u = userById(id),
    copia = (x) => JSON.parse(JSON.stringify(x));
  const c = new ClienteColoso({
    inicio: copia(await s.operacion.estadoPara(u)),
    ErrorDeRed: SinRed,
    reintento: 20,
    reducir: (e, a) => operationsReducer(e, { ...a.datos, kind: a.kind, role: u.role, user: u.id }),
    pedir: async (ruta, datos) => {
      if (red.caida) throw new SinRed();
      if (ruta === '/api/estado') return { bien: true, ...copia(await s.operacion.estadoPara(u)) };
      const r = copia(await s.operacion.ejecutar(u, copia(datos)));
      if (red.pierdeRespuesta) {
        red.pierdeRespuesta = false;
        throw new SinRed();
      }
      return { ...r, bien: r.ok };
    },
  });
  s.operacion.on('cambio', (x) => {
    const p = copia(s.operacion.parches(x, u));
    if (!red.sinAvisos) setTimeout(() => c.recibir(x.rev, p, x.accion), Math.random() * 5);
  });
  return c;
}
const igualQueServidor = async (s, c, id) =>
  assert.deepEqual(JSON.parse(JSON.stringify(c.visible)), JSON.parse(JSON.stringify(await s.ver(id))));

test('Ventas escribe y envía; Bodega lo ve sin recargar', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const ventas = await equipo(s, 'adiela'),
    bodega = await equipo(s, 'bodega');
  for (const client of ['T', 'Ti', 'Tienda viva'])
    ventas.enviar('DRAFT', { draft: borrador(ventas.visible, { client }) });
  assert.ok(ventas.enviar('SUBMIT', {}));
  assert.equal(ventas.visible.orders[0].client, 'Tienda viva', 'aparece al instante');
  assert.equal(ventas.visible.draft.client, '');
  await hasta(() => !ventas.pendientes.length);
  const { id } = ventas.visible.orders[0];
  assert.ok(ventas.enviar('AUTHORIZE', { id }));
  await hasta(() => bodega.visible.orders.some((o) => o.id === id));
  await hasta(() => !ventas.pendientes.length);
  await igualQueServidor(s, ventas, 'adiela');
  await igualQueServidor(s, bodega, 'bodega');
});

test('sin internet guarda en cola y al volver no pierde ni repite nada', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const red = { caida: true },
    c = await equipo(s, 'diseno', red);
  for (const text of ['uno', 'dos', 'tres']) assert.ok(c.enviar('DESIGN_NOTE', { noteType: 'Otro', text }));
  await hasta(() => !c.enLinea);
  assert.equal(c.pendientes.length, 3);
  red.pierdeRespuesta = true;
  red.caida = false;
  await hasta(() => !c.pendientes.length);
  assert.ok(c.enLinea);
  assert.deepEqual(
    (await s.ver('diseno')).designNotes.map((n) => n.text),
    ['tres', 'dos', 'uno'],
  );
  await igualQueServidor(s, c, 'diseno');
});

test('si otra persona se adelanta, la pantalla vuelve atrás y dice por qué', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const ventas = await equipo(s, 'adiela', { sinAvisos: true }),
    id = ventas.visible.orders.find((o) => o.status === 'En revisión').id;
  await s.hacer('adiela', 'RETURN', { id, reason: 'Falta la dirección' });
  assert.ok(ventas.enviar('RETURN', { id, reason: 'Otro motivo' }));
  await hasta(() => !ventas.pendientes.length);
  assert.match(ventas.leerAviso(), /No se pudo completar/);
  await ventas.recargar();
  assert.equal(ventas.visible.orders.find((o) => o.id === id).returnReason, 'Falta la dirección');
});

test('muchos equipos a la vez terminan con la misma información', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const equipos = await Promise.all(
    ['adiela', 'adiela', 'diseno', 'diseno', 'local-2281', 'local-2265', 'martha'].map(async (id) => [
      id,
      await equipo(s, id),
    ]),
  );
  for (let i = 0; i < 8; i++)
    for (const [k, [id, c]] of equipos.entries()) {
      if (id.startsWith('local')) c.enviar('RETAIL_CLIENT', { client: { name: `C-${k}-${i}` } });
      else if (id !== 'martha') c.enviar('DESIGN_NOTE', { noteType: 'Otro', text: `N-${k}-${i}` });
      await pausa(Math.random() * 4);
    }
  await hasta(() => equipos.every(([, c]) => !c.pendientes.length && c.base.rev === equipos[0][1].base.rev));
  const martha = equipos.at(-1)[1].visible;
  assert.equal(martha.designNotes.length, 32);
  assert.equal(martha.retail.clients.length, 16);
  for (const [id, c] of equipos) await igualQueServidor(s, c, id);
});

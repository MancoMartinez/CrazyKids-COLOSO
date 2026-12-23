// Recibe las acciones de las áreas, aplica las reglas del negocio y avisa a los equipos conectados.
import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { diferencias } from '../../src/servidor/parche.js';
import { vistaDe } from './vista.js';

const MAX_HISTORIAL = 4000;
// Lo que queda en el historial de la base, sin la llave ni las fotos.
const paraHistorial = ({ authKey, current, next, ...datos }) =>
  datos.article?.photo ? { ...datos, article: { ...datos.article, photo: '(foto)' } } : datos;

export class ServicioOperacion extends EventEmitter {
  #cache = null;
  #turno = Promise.resolve();
  #vistas = new WeakMap();

  constructor({ repositorio, reglas, cuentas }) {
    super();
    this.setMaxListeners(0);
    Object.assign(this, { repositorio, reglas, cuentas });
  }
  async iniciar() {
    await this.repositorio.iniciar(this.reglas.initialOperations());
    this.#cache = await this.repositorio.leer();
  }

  // Una vista por área y local: se calcula una vez por versión del estado, no una por persona conectada.
  vista(estado, usuario) {
    let m = this.#vistas.get(estado);
    if (!m) this.#vistas.set(estado, (m = new Map()));
    const clave = `${usuario.role}|${usuario.storeId || ''}`;
    if (!m.has(clave)) m.set(clave, vistaDe(estado, usuario));
    return m.get(clave);
  }
  parches(cambio, usuario) {
    return diferencias(this.vista(cambio.antes, usuario), this.vista(cambio.despues, usuario));
  }

  async estadoPara(usuario) {
    const borrador = (await this.repositorio.borrador(usuario.id)) || this.reglas.blankDraft();
    // Solo Ventas arma pedidos; a las demás áreas no les viaja ni el precio del pedido en blanco.
    if (usuario.role !== 'sales') borrador.lines = [];
    const { rev, datos } = this.#cache;
    return { rev, operaciones: { ...this.vista(datos, usuario), draft: borrador } };
  }

  // Las acciones entran en fila: la segunda ve lo que dejó la primera.
  async ejecutar(usuario, accion) {
    const llave = await this.#revisarLlave(usuario, accion.datos);
    if (llave.motivo) return { ok: false, motivo: llave.motivo };
    const turno = this.#turno.then(() => this.#aplicar(usuario, accion, llave));
    this.#turno = turno.catch(() => {});
    return turno;
  }

  async #revisarLlave(usuario, datos) {
    const escrita = datos.authKey ?? datos.current;
    if (escrita === undefined) return { valor: randomUUID() };
    if (typeof escrita !== 'string') return { motivo: 'La llave no es correcta.' };
    const r = await this.cuentas.revisarLlave(usuario, escrita);
    return r.ok ? { valor: escrita } : { motivo: r.motivo };
  }

  async #aplicar(usuario, { id, kind, datos }, llave) {
    const r = await this.repositorio.transaccion(async (u) => {
      const rev = await u.rev();
      if (this.#cache?.rev !== rev) this.#cache = await u.estado();
      const antes = this.#cache.datos;
      if (await u.yaAplicada(id)) return { ok: true, repetida: true, rev };

      const borrador = (await u.borrador(usuario.id)) || this.reglas.blankDraft(),
        entrada = { ...antes, draft: borrador, authKey: llave.valor },
        // El área y el usuario salen de la sesión, nunca de lo que mande el navegador.
        salida = this.reglas.operationsReducer(entrada, {
          ...datos,
          type: 'OPS',
          kind,
          role: usuario.role,
          user: usuario.id,
        });
      if (salida === entrada) return { ok: false };

      const { draft, authKey, ...resto } = salida;
      if (draft !== borrador) await u.guardarBorrador(usuario.id, draft);
      const cambio = Object.keys(resto).some((k) => resto[k] !== antes[k]);
      if (!cambio) return { ok: true, rev, borrador: draft };

      if (resto.history.length > MAX_HISTORIAL) resto.history = resto.history.slice(-MAX_HISTORIAL * 0.75);
      const texto = JSON.stringify(resto);
      await u.guardar(rev + 1, texto, {
        id,
        usuarioId: usuario.id,
        area: usuario.role,
        tipo: kind,
        datos: paraHistorial(datos),
      });
      return {
        ok: true,
        rev: rev + 1,
        antes,
        despues: JSON.parse(texto),
        borrador: draft === borrador ? undefined : draft,
        llaveNueva: authKey === llave.valor ? undefined : authKey,
      };
    });
    if (!r.ok) return { ok: false, motivo: 'No se pudo completar. Revisa los datos y el estado actual.' };
    if (r.repetida) return { ok: true, rev: r.rev, recargar: true };
    if (!r.despues) return { ok: true, rev: r.rev, borrador: r.borrador };
    if (r.llaveNueva) await this.cuentas.guardarLlave(r.llaveNueva);
    this.#cache = { rev: r.rev, datos: r.despues };
    const cambio = { rev: r.rev, accion: id, antes: r.antes, despues: r.despues };
    this.emit('cambio', cambio);
    return { ok: true, rev: r.rev, parches: this.parches(cambio, usuario), borrador: r.borrador };
  }
}

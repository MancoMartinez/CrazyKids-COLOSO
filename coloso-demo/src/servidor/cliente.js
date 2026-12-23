// Mantiene al día el estado compartido en este equipo.
//   base        última versión confirmada por el servidor
//   pendientes  acciones hechas aquí que el servidor todavía no confirma
//   visible     base + pendientes: lo que muestra la pantalla
// La pantalla responde al instante y el servidor decide. Si rechaza una acción, se quita y la pantalla vuelve atrás.
import { aplicar } from './parche.js';

const nuevoId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

const mismoPedido = (a, b) => a.id === b.id && a.field === b.field;
const seEscriben = { DRAFT: () => true, ASSIGN: mismoPedido, PACK_NOTE: mismoPedido };

export class ClienteColoso {
  #oyentes = new Set();
  #enEspera = new Map();
  #enviando = false;

  constructor({ inicio, reducir, pedir, ErrorDeRed, reintento = 2500 }) {
    Object.assign(this, { reducir, pedir, ErrorDeRed, reintento });
    this.base = { rev: inicio.rev, operaciones: inicio.operaciones };
    this.pendientes = [];
    this.visible = inicio.operaciones;
    this.enLinea = true;
    this.aviso = null;
  }

  suscribir(f) {
    this.#oyentes.add(f);
    return () => this.#oyentes.delete(f);
  }
  #avisar() {
    for (const f of this.#oyentes) f(this);
  }
  #recalcular() {
    this.visible = this.pendientes.reduce((s, p) => this.reducir(s, p), this.base.operaciones);
    this.#avisar();
  }

  // Devuelve true si la acción cumple las reglas y quedó en camino al servidor.
  enviar(kind, datos) {
    const accion = { id: nuevoId(), kind, datos },
      siguiente = this.reducir(this.visible, accion);
    if (siguiente === this.visible) return false;
    // Lo que se escribe letra por letra reemplaza a lo anterior que aún no salió: solo importa el último texto.
    const ultimo = this.pendientes.at(-1);
    if (ultimo && !ultimo.enviada && ultimo.kind === kind && seEscriben[kind]?.(ultimo.datos, datos))
      this.pendientes.pop();
    this.pendientes.push(accion);
    this.visible = siguiente;
    this.#avisar();
    this.#despachar();
    return true;
  }

  async #despachar() {
    if (this.#enviando) return;
    this.#enviando = true;
    try {
      while (this.pendientes.length) {
        const p = this.pendientes[0];
        p.enviada = true;
        let r;
        try {
          r = await this.pedir('/api/acciones', { id: p.id, kind: p.kind, datos: p.datos });
        } catch (e) {
          if (!(e instanceof this.ErrorDeRed)) throw e;
          this.#conexion(false);
          await new Promise((listo) => setTimeout(listo, this.reintento));
          continue;
        }
        if (r.estado === 401) return;
        this.#conexion(true);
        // Se quita por id: el aviso en vivo pudo confirmarla antes que esta respuesta.
        this.pendientes = this.pendientes.filter((x) => x.id !== p.id);
        if (!r.bien) this.aviso = r.motivo || 'No se pudo completar.';
        if (r.borrador) this.base = { ...this.base, operaciones: { ...this.base.operaciones, draft: r.borrador } };
        if (r.recargar) await this.recargar();
        else if (r.parches) this.recibir(r.rev, r.parches);
        this.#recalcular();
      }
    } finally {
      this.#enviando = false;
    }
  }

  // Los cambios se aplican en orden. Si falta uno en medio, se pide el estado completo.
  recibir(rev, parches, accion) {
    if (rev > this.base.rev) this.#enEspera.set(rev, { parches, accion });
    let avance = false;
    for (let n; (n = this.#enEspera.get(this.base.rev + 1)); avance = true) {
      const siguiente = this.base.rev + 1;
      this.#enEspera.delete(siguiente);
      const { draft } = this.base.operaciones;
      this.base = { rev: siguiente, operaciones: { ...aplicar(this.base.operaciones, n.parches), draft } };
      if (n.accion) this.#confirmar(n.accion);
    }
    if (avance) this.#recalcular();
    if (this.#enEspera.size) setTimeout(() => this.#enEspera.size && this.recargar(), 1500);
  }
  // Un pedido enviado deja el borrador en blanco; ese borrador nuevo llega en la respuesta, no en el aviso en vivo.
  #confirmar(id) {
    const p = this.pendientes.find((x) => x.id === id);
    if (!p) return;
    const { draft } = this.reducir(this.base.operaciones, p);
    if (['SUBMIT', 'EDIT_RETURNED', 'PRICE_OVERRIDE'].includes(p.kind))
      this.base = { ...this.base, operaciones: { ...this.base.operaciones, draft } };
    this.pendientes = this.pendientes.filter((x) => x.id !== id);
  }

  async recargar() {
    try {
      const r = await this.pedir('/api/estado');
      if (!r.bien) return;
      this.#enEspera.clear();
      if (r.rev >= this.base.rev) this.base = { rev: r.rev, operaciones: r.operaciones };
      this.#conexion(true);
      this.#recalcular();
    } catch (e) {
      if (!(e instanceof this.ErrorDeRed)) throw e;
      this.#conexion(false);
    }
  }

  #conexion(si) {
    if (this.enLinea === si) return;
    this.enLinea = si;
    this.#avisar();
  }
  leerAviso() {
    const a = this.aviso;
    this.aviso = null;
    return a;
  }

  escuchar(fuente) {
    fuente.addEventListener('hola', (e) => {
      this.#conexion(true);
      if (JSON.parse(e.data).rev !== this.base.rev) this.recargar();
    });
    fuente.addEventListener('cambio', (e) => {
      const { rev, parches, accion } = JSON.parse(e.data);
      this.recibir(rev, parches, accion);
    });
    fuente.addEventListener('cerrada', () => location.assign('/'));
    fuente.addEventListener('error', () => {
      this.#conexion(false);
      // 2 = cerrada del todo (sesión vencida): recargar descubre el motivo y lleva a la página de acceso.
      if (fuente.readyState === 2) setTimeout(() => location.reload(), 5000);
    });
  }
}

// Inicio de sesión, contraseñas, sesiones y la llave de autorización de Martha.
import { EventEmitter } from 'node:events';
import { cifrar, coincide, claveFalsa, claveTemporal, huella, llaveNueva, testigo } from '../infra/claves.js';
import { Limite } from '../infra/limite.js';

const HORAS = 12;
const MIN_CLAVE = 8;
const venceEn = () => new Date(Date.now() + HORAS * 3600000);
const espera = 'Demasiados intentos. Espera 15 minutos o pide una contraseña nueva a Administración.';

export class ServicioCuentas extends EventEmitter {
  constructor({ repositorio, usuarios }) {
    super();
    this.setMaxListeners(0);
    Object.assign(this, {
      repositorio,
      usuarios,
      porUsuario: new Limite(6, 15),
      porEquipo: new Limite(40, 15),
      porLlave: new Limite(5, 15),
    });
  }

  async entrar(nombre, clave, equipo) {
    const u = this.usuarios.findUser(nombre),
      quien = `${u?.id || 'nadie'}|${equipo}`;
    if (this.porUsuario.bloqueado(quien) || this.porEquipo.bloqueado(equipo)) return { ok: false, motivo: espera };
    const cuenta = u && (await this.repositorio.cuenta(u.id));
    const bien = await coincide(clave, cuenta?.clave || claveFalsa);
    if (!cuenta?.activa || !bien) {
      this.porUsuario.fallo(quien);
      this.porEquipo.fallo(equipo);
      return { ok: false, motivo: 'Usuario o contraseña incorrectos.' };
    }
    this.porUsuario.acierto(quien);
    const token = testigo();
    await this.repositorio.abrirSesion(huella(token), u.id, venceEn());
    return { ok: true, token, cambiar: cuenta.cambiar, usuario: u };
  }

  async sesion(token) {
    if (!token) return null;
    const h = huella(token),
      s = await this.repositorio.sesion(h),
      usuario = s && this.usuarios.userById(s.usuario_id);
    if (!usuario) return null;
    // La sesión se alarga mientras se usa; vence tras 12 horas sin actividad.
    let extendida = false;
    if (new Date(s.vence) - Date.now() < (HORAS / 2) * 3600000) {
      await this.repositorio.extender(h, venceEn());
      extendida = true;
    }
    return { usuario, cambiar: s.cambiar, huella: h, extendida };
  }

  async salir(token) {
    if (!token) return;
    await this.repositorio.cerrarSesion(huella(token));
    this.emit('cerrada', { huella: huella(token) });
  }

  async cambiarClave(sesion, actual, nueva) {
    const u = sesion.usuario,
      quien = `clave|${u.id}`;
    if (this.porUsuario.bloqueado(quien)) return { ok: false, motivo: espera };
    const cuenta = await this.repositorio.cuenta(u.id);
    if (!(await coincide(actual, cuenta.clave))) {
      this.porUsuario.fallo(quien);
      return { ok: false, motivo: 'La contraseña actual no es correcta.' };
    }
    if (nueva.length < MIN_CLAVE) return { ok: false, motivo: `Usa al menos ${MIN_CLAVE} caracteres.` };
    if (nueva === actual) return { ok: false, motivo: 'Escribe una contraseña distinta a la actual.' };
    if (this.usuarios.findUser(nueva)) return { ok: false, motivo: 'No uses un nombre de usuario como contraseña.' };
    await this.repositorio.guardarClave(u.id, await cifrar(nueva), false);
    await this.repositorio.cerrarOtras(u.id, sesion.huella);
    this.emit('cerrada', { usuarioId: u.id, menos: sesion.huella });
    return { ok: true };
  }

  // Contraseña temporal: se muestra una sola vez y pide cambio al entrar.
  async restablecer(id) {
    if (!this.usuarios.userById(id)) return null;
    const clave = claveTemporal();
    await this.repositorio.guardarClave(id, await cifrar(clave), true);
    await this.repositorio.cerrarOtras(id);
    this.emit('cerrada', { usuarioId: id });
    return clave;
  }

  async listar() {
    const cuentas = new Map((await this.repositorio.cuentas()).map((c) => [c.usuario_id, c]));
    return this.usuarios.users.map((u) => ({
      id: u.id,
      nombre: u.name,
      titulo: u.title,
      creada: cuentas.has(u.id),
      temporal: !!cuentas.get(u.id)?.cambiar,
    }));
  }

  async crearFaltantes() {
    const nuevas = [];
    for (const c of await this.listar())
      if (!c.creada) nuevas.push({ id: c.id, nombre: c.nombre, clave: await this.restablecer(c.id) });
    let llave;
    if (!(await this.repositorio.secreto('llave'))) await this.guardarLlave((llave = llaveNueva()));
    return { nuevas, llave };
  }

  async revisarLlave(usuario, escrita) {
    if (this.porLlave.bloqueado(usuario.id))
      return { ok: false, motivo: 'Demasiados intentos con la llave. Espera 15 minutos.' };
    const guardada = await this.repositorio.secreto('llave');
    if (guardada && (await coincide(escrita, guardada))) {
      this.porLlave.acierto(usuario.id);
      return { ok: true };
    }
    this.porLlave.fallo(usuario.id);
    return { ok: false, motivo: 'La llave no es correcta.' };
  }
  async guardarLlave(llave) {
    await this.repositorio.guardarSecreto('llave', await cifrar(llave));
  }
}

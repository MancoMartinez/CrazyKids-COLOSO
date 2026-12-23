// Lectura y escritura del estado, los borradores y el historial. Solo SQL: aquí no hay reglas del negocio.
export class RepositorioOperacion {
  constructor(db) {
    this.db = db;
  }
  async iniciar(inicial) {
    await this.db.consultar('INSERT INTO estado (id, rev, datos) VALUES (1, 1, $1) ON CONFLICT (id) DO NOTHING', [
      JSON.stringify(inicial),
    ]);
  }
  // Bloquea la fila: dos cambios a la vez se aplican uno después del otro, nunca encima.
  transaccion(tarea) {
    return this.db.transaccion((q) => tarea(new Unidad(q)));
  }
  leer() {
    return new Unidad(this.db.consultar).estado(false);
  }
  borrador(usuarioId) {
    return new Unidad(this.db.consultar).borrador(usuarioId);
  }
}

class Unidad {
  constructor(q) {
    this.q = q;
  }
  async rev() {
    const [f] = await this.q('SELECT rev FROM estado WHERE id = 1 FOR UPDATE');
    return Number(f.rev);
  }
  async estado() {
    const [f] = await this.q('SELECT rev, datos FROM estado WHERE id = 1');
    return { rev: Number(f.rev), datos: JSON.parse(f.datos) };
  }
  async borrador(usuarioId) {
    const [f] = await this.q('SELECT datos FROM borradores WHERE usuario_id = $1', [usuarioId]);
    return f ? JSON.parse(f.datos) : null;
  }
  async yaAplicada(accionId) {
    return (await this.q('SELECT 1 FROM movimientos WHERE accion_id = $1', [accionId])).length > 0;
  }
  async guardarBorrador(usuarioId, borrador) {
    await this.q(
      `INSERT INTO borradores (usuario_id, datos) VALUES ($1, $2)
       ON CONFLICT (usuario_id) DO UPDATE SET datos = EXCLUDED.datos, actualizado = now()`,
      [usuarioId, JSON.stringify(borrador)],
    );
  }
  async guardar(rev, texto, movimiento) {
    // Copia del día: el estado como estaba antes del primer cambio de hoy (hora de Bogotá).
    const hoy = `(now() AT TIME ZONE 'America/Bogota')::date`;
    await this.q(
      `INSERT INTO copias (dia, rev, datos) SELECT ${hoy}, rev, datos FROM estado
       WHERE NOT EXISTS (SELECT 1 FROM copias WHERE dia = ${hoy}) ON CONFLICT DO NOTHING`,
    );
    await this.q(`DELETE FROM copias WHERE dia < ${hoy} - 30`);
    await this.q('UPDATE estado SET rev = $1, datos = $2, actualizado = now() WHERE id = 1', [rev, texto]);
    await this.q(
      'INSERT INTO movimientos (accion_id, rev, usuario_id, area, tipo, datos) VALUES ($1, $2, $3, $4, $5, $6)',
      [movimiento.id, rev, movimiento.usuarioId, movimiento.area, movimiento.tipo, JSON.stringify(movimiento.datos)],
    );
  }
}

export class RepositorioCuentas {
  constructor(db) {
    this.q = db.consultar;
  }
  cuentas() {
    return this.q('SELECT usuario_id, activa, cambiar, actualizada FROM cuentas');
  }
  async cuenta(id) {
    return (await this.q('SELECT * FROM cuentas WHERE usuario_id = $1', [id]))[0];
  }
  async guardarClave(id, clave, cambiar) {
    await this.q(
      `INSERT INTO cuentas (usuario_id, clave, cambiar) VALUES ($1, $2, $3)
       ON CONFLICT (usuario_id) DO UPDATE SET clave = EXCLUDED.clave, cambiar = EXCLUDED.cambiar, actualizada = now()`,
      [id, clave, cambiar],
    );
  }
  async abrirSesion(huella, id, vence) {
    await this.q('DELETE FROM sesiones WHERE vence < now()');
    await this.q('INSERT INTO sesiones (huella, usuario_id, vence) VALUES ($1, $2, $3)', [huella, id, vence]);
  }
  async sesion(huella) {
    return (
      await this.q(
        `SELECT s.usuario_id, s.vence, c.cambiar FROM sesiones s JOIN cuentas c USING (usuario_id)
         WHERE s.huella = $1 AND s.vence > now() AND c.activa`,
        [huella],
      )
    )[0];
  }
  async extender(huella, vence) {
    await this.q('UPDATE sesiones SET vence = $2 WHERE huella = $1', [huella, vence]);
  }
  async cerrarSesion(huella) {
    await this.q('DELETE FROM sesiones WHERE huella = $1', [huella]);
  }
  async cerrarOtras(id, huella = '') {
    await this.q('DELETE FROM sesiones WHERE usuario_id = $1 AND huella <> $2', [id, huella]);
  }
  async secreto(nombre) {
    return (await this.q('SELECT clave FROM secretos WHERE nombre = $1', [nombre]))[0]?.clave;
  }
  async guardarSecreto(nombre, clave) {
    await this.q(
      'INSERT INTO secretos (nombre, clave) VALUES ($1, $2) ON CONFLICT (nombre) DO UPDATE SET clave = EXCLUDED.clave',
      [nombre, clave],
    );
  }
}

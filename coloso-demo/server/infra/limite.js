// Límite de intentos fallidos en memoria: frena a quien prueba contraseñas o llaves al azar.
export class Limite {
  constructor(maximo, minutos, ahora = Date.now) {
    Object.assign(this, { maximo, ventana: minutos * 60000, ahora, fallos: new Map() });
  }
  #vigente(quien) {
    const f = this.fallos.get(quien);
    if (f && f.hasta <= this.ahora()) this.fallos.delete(quien);
    return this.fallos.get(quien);
  }
  bloqueado(quien) {
    return (this.#vigente(quien)?.n || 0) >= this.maximo;
  }
  fallo(quien) {
    const f = this.#vigente(quien) || { n: 0, hasta: this.ahora() + this.ventana };
    f.n++;
    if (this.fallos.size > 5000) this.fallos.delete(this.fallos.keys().next().value);
    this.fallos.set(quien, f);
  }
  acierto(quien) {
    this.fallos.delete(quien);
  }
}

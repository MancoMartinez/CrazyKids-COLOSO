/* ═══════════════════════════════════════════════════════════════════
   GEOMETRÍA DE MARCA
   Nada aquí es inventado. Todo salió de medir app/static/ck-logo.png
   del repositorio del bot: la cabeza se halló por inundación desde el
   borde, y los rayos por barrido radial de 2.880 muestras.

   Centro de la cabeza (209.6, 148.4), radio 27 px.
   Quince rayos. Ángulo en grados con el sistema de la imagen, donde
   90 apunta hacia abajo. Largo normalizado contra el rayo más largo.
   ═══════════════════════════════════════════════════════════════════ */
export const RAYOS = [
  [16.6, 0.712],
  [52.2, 0.726],
  [69.0, 1.0],
  [80.9, 0.991],
  [97.1, 0.991],
  [117.1, 0.731],
  [160.9, 0.717],
  [184.6, 0.708],
  [206.1, 0.699],
  [229.9, 0.689],
  [252.2, 0.68],
  [276.0, 0.68],
  [299.6, 0.685],
  [332.0, 0.694],
  [354.6, 0.703],
];

export const R_CABEZA = 0.146;

/* Grosor por función dentro de la figura. Las piernas cargan el trazo
   más ancho, la corona el más fino. */
export function anchoDe([deg, largo]) {
  if (largo > 0.95) return 0.088; // piernas
  if (deg < 170 && deg > 10) return 0.056; // brazos
  return 0.046; // corona
}

/* El degradado del logo es VERTICAL, no radial. Muestreado fila por
   fila: azul plano en la corona, violeta al medio, rosa en los pies. */
const PARADAS = [
  [0.0, 251, 121, 190],
  [0.12, 243, 119, 192],
  [0.3, 200, 104, 206],
  [0.48, 139, 84, 226],
  [0.6, 101, 71, 239],
  [0.83, 57, 57, 255],
  [1.0, 57, 57, 255],
];

/** h va de 0 (pies, rosa) a 1 (corona, azul). Devuelve [r,g,b] en 0..1 */
export function colorEn(h) {
  const x = Math.max(0, Math.min(1, h));
  for (let i = 0; i < PARADAS.length - 1; i++) {
    const a = PARADAS[i],
      b = PARADAS[i + 1];
    if (x >= a[0] && x <= b[0]) {
      const t = (x - a[0]) / (b[0] - a[0] || 1);
      return [(a[1] + (b[1] - a[1]) * t) / 255, (a[2] + (b[2] - a[2]) * t) / 255, (a[3] + (b[3] - a[3]) * t) / 255];
    }
  }
  const u = PARADAS[PARADAS.length - 1];
  return [u[1] / 255, u[2] / 255, u[3] / 255];
}

export function hexEn(h) {
  const c = colorEn(h);
  const f = (v) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${f(c[0])}${f(c[1])}${f(c[2])}`;
}

/* Extremos verticales de la figura, para normalizar la altura. */
export const Y_MIN = -1.03;
export const Y_RANGO = 1.76;

/* ═══════════════════════════════════════════════════════════════════
   EL EMBUDO DEL CRM
   Siete etapas, tomadas de ETAPAS_PIPELINE en app/crm_router.py. El
   tablero tiene nueve columnas: estas siete más `frio` y `perdido`,
   que son salidas y no un paso más adelante.
   ═══════════════════════════════════════════════════════════════════ */
export const ETAPAS = [
  'Nuevo lead',
  'Contactado',
  'Interesado',
  'Cotización enviada',
  'Pendiente de pago',
  'Venta exitosa',
  'Cliente recurrente',
];

/* Siete de los quince rayos, ordenados de la corona a la pierna. Al
   avanzar el embudo se baja por el degradado: azul arriba, rosa abajo.
   Van repartidos por toda la figura y no en un arco de un solo lado.
   Siete rayos contiguos encendidos dejaban media figura apagada y el
   medidor se leía roto. */
export const RAYOS_EMBUDO = [
  [276.0, 0.68],
  [229.9, 0.689],
  [332.0, 0.694],
  [184.6, 0.708],
  [16.6, 0.712],
  [117.1, 0.731],
  [80.9, 0.991],
];

/* Diez de los quince rayos, uno por capa del documento, ordenados de
   la corona a la pierna y repartidos por toda la figura. Avanzar en la
   presentación baja por el degradado de la marca: azul arriba, rosa
   abajo. Los cinco que faltan se encienden al recorrer la última capa:
   la figura solo cierra cuando el documento se recorrió entero. */
export const RAYOS_CAPAS = [
  [276.0, 0.68],
  [252.2, 0.68],
  [299.6, 0.685],
  [229.9, 0.689],
  [332.0, 0.694],
  [206.1, 0.699],
  [354.6, 0.703],
  [160.9, 0.717],
  [52.2, 0.726],
  [97.1, 0.991],
];

/* Altura normalizada de un rayo, 1 en la corona y 0 en los pies.
   En el sistema de la imagen 90 grados apunta hacia abajo. */
export function alturaDe(deg) {
  return (1 - Math.sin((deg * Math.PI) / 180)) / 2;
}

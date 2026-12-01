/* Geometría de marca. Nada de esto se inventó aquí.
   Salió de medir crazykids-bot/app/static/ck-logo.png: la cabeza por
   inundación desde el borde, los rayos por barrido radial de 2.880
   muestras. Centro (209.6, 148.4), radio 27 px.
   Ángulo en grados con el sistema de la imagen, donde 90 apunta abajo. */
export const RAYOS = [
  [16.6, 0.712], [52.2, 0.726], [69.0, 1.000], [80.9, 0.991], [97.1, 0.991],
  [117.1, 0.731], [160.9, 0.717], [184.6, 0.708], [206.1, 0.699], [229.9, 0.689],
  [252.2, 0.680], [276.0, 0.680], [299.6, 0.685], [332.0, 0.694], [354.6, 0.703],
]

export const R_CABEZA = 0.146

/* Grosor por función. Las piernas cargan el trazo más ancho. */
export function anchoDe([deg, largo]) {
  if (largo > 0.95) return 0.088
  if (deg < 170 && deg > 10) return 0.056
  return 0.046
}

/* El degradado del logo es vertical, no radial. Muestreado fila por fila:
   rosa en los pies, violeta al medio, azul plano en la corona. */
const PARADAS = [
  [0.00, 251, 121, 190], [0.12, 243, 119, 192], [0.30, 200, 104, 206],
  [0.48, 139, 84, 226], [0.60, 101, 71, 239], [0.83, 57, 57, 255],
  [1.00, 57, 57, 255],
]

/** h de 0 (pies, rosa) a 1 (corona, azul). Devuelve [r,g,b] en 0..1 */
export function colorEn(h) {
  const x = Math.max(0, Math.min(1, h))
  for (let i = 0; i < PARADAS.length - 1; i++) {
    const a = PARADAS[i], b = PARADAS[i + 1]
    if (x >= a[0] && x <= b[0]) {
      const t = (x - a[0]) / (b[0] - a[0] || 1)
      return [
        (a[1] + (b[1] - a[1]) * t) / 255,
        (a[2] + (b[2] - a[2]) * t) / 255,
        (a[3] + (b[3] - a[3]) * t) / 255,
      ]
    }
  }
  return [57 / 255, 57 / 255, 255 / 255]
}

export function hexEn(h) {
  const c = colorEn(h)
  const f = (v) => Math.round(v * 255).toString(16).padStart(2, '0')
  return `#${f(c[0])}${f(c[1])}${f(c[2])}`
}

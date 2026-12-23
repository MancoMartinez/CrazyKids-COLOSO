// Formaciones del campo de partículas. Cada formación escribe, para la
// partícula i, su posición objetivo (x, y, z) y su color en `o`.
// Coordenadas de mundo: cámara en z = 10, fov 45: alto visible ≈ 8.28.
import { C } from '../palette.js'

export const N = 6000
const TAU = Math.PI * 2

// Posiciones de mundo compartidas con la capa DOM (etiquetas alineadas).
export const NODOS = {
  direccion: [3.3, 2.3],
  ventas: [0.5, -0.2],
  produccion: [2.5, -1.15],
  bodega: [4.3, -0.2],
  tiendas: [6.1, -1.4],
}
export const ESTACIONES_Y = -2.3
export const ESTACIONES_X = [-6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3]
export const BINS = {
  aptas: [4.0, 1.55],
  correccion: [4.0, -0.35],
  promocion: [4.0, -2.25],
}
export const CAMINO = [[0.4, -2.1], [2.8, -0.4], [5.2, 1.3]]
export const TRIANGULO = {
  tienda: [1.0, -1.7],
  admin: [3.2, 1.9],
  bodega: [5.4, -1.7],
}

let wordPts = null
// Muestra el texto COLOSO en un canvas y guarda los puntos (x, y).
export function prepararPalabra(texto = 'COLOSO') {
  const w = 1400, h = 320
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = "800 250px 'Archivo Variable', 'Archivo', system-ui, sans-serif"
  g.fillText(texto, w / 2, h / 2 + 10)
  const d = g.getImageData(0, 0, w, h).data
  const pts = []
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
    if (d[(y * w + x) * 4 + 3] > 128) pts.push([(x - w / 2) / 118, -(y - h / 2) / 118])
  }
  // mezcla determinista para repartir bien las partículas
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(hash(i * 7.13) * (i + 1)); const t = pts[i]; pts[i] = pts[j]; pts[j] = t
  }
  wordPts = pts
}

export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
function set(o, x, y, z, c, size = 1) { o.x = x; o.y = y; o.z = z; o.c = c; o.s = size }
function bola(o, cx, cy, r, s1, s2, s3, c, t, size = 1) {
  const th = s1 * TAU + t * 0.25, ph = Math.acos(2 * s2 - 1), rr = r * Math.cbrt(s3)
  set(o, cx + rr * Math.sin(ph) * Math.cos(th), cy + rr * Math.cos(ph), rr * Math.sin(ph) * Math.sin(th), c, size)
}

export const FORMACIONES = {
  palabra(i, a, b, c, t, o) {
    if (!wordPts || i > N * 0.82) {
      // polvo alrededor
      const r = 6 + a * 6, th = b * TAU + t * 0.02
      set(o, Math.cos(th) * r, (c - 0.5) * 8, Math.sin(th) * r - 4, mix(C.iris, C.lila, a), 0.6)
      return
    }
    const p = wordPts[i % wordPts.length]
    const k = (p[0] + 6) / 12
    const ola = Math.sin(t * 1.4 + p[0] * 0.9) * 0.05
    set(o, p[0] + (a - 0.5) * 0.05, p[1] + 0.95 + ola + (b - 0.5) * 0.05, (c - 0.5) * 0.4, mix(C.iris2, C.lila, k), 1)
  },

  caos(i, a, b, c, t, o) {
    const x = (a - 0.5) * 18 + Math.sin(t * 0.3 + i) * 0.4
    const y = (b - 0.5) * 10 + Math.cos(t * 0.25 + i * 0.7) * 0.4
    const z = (c - 0.5) * 8 - 1
    const col = a < 0.33 ? C.coral : a < 0.66 ? C.ambar : C.iris
    set(o, x, y, z, col, 0.8)
  },

  fugas(i, a, b, c, t, o) {
    const q = i % 4
    const cx = [1.6, 5.2, 1.6, 5.2][q], cy = [1.6, 1.6, -1.6, -1.6][q]
    if (a < 0.7) bola(o, cx, cy, 0.85, a / 0.7, b, c, C.coral, t, 0.9)
    else {
      const f = (t * 0.35 + b) % 1
      set(o, cx + (c - 0.5) * 0.5, cy - 0.7 - f * 2.6, (a - 0.85) * 2, mix(C.coral, C.fondo2, f), 0.7 * (1 - f))
    }
  },

  red(i, a, b, c, t, o) {
    const nombres = ['ventas', 'produccion', 'bodega', 'tiendas', 'direccion']
    const cols = [C.iris, C.coral, C.menta, C.ambar, C.lila]
    if (a < 0.38) {
      const k = i % 5, p = NODOS[nombres[k]]
      bola(o, p[0], p[1], 0.38, b, c, hash(i), cols[k], t)
      return
    }
    // flujo por los enlaces
    const enlaces = [[0, 1], [1, 2], [2, 3], [4, 0], [4, 1], [4, 2], [4, 3]]
    const e = enlaces[i % enlaces.length]
    const p = NODOS[nombres[e[0]]], q = NODOS[nombres[e[1]]]
    const u = (b + t * 0.11) % 1
    const curva = Math.sin(u * Math.PI) * 0.35
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy)
    const nx = -dy / len, ny = dx / len
    const j = (c - 0.5) * 0.12
    set(o, p[0] + dx * u + nx * (curva + j), p[1] + dy * u + ny * (curva + j), (hash(i) - 0.5) * 0.2, mix(cols[e[0]], cols[e[1]], u), 0.7)
  },

  orden(i, a, b, c, t, o) {
    // la hoja (la orden de pedido) y dos corrientes que salen de ella
    if (a < 0.55) {
      const gx = Math.floor(b * 26), gy = Math.floor(c * 34)
      set(o, 1.0 + gx * 0.108, -1.6 + gy * 0.1, -0.2, gy % 6 === 0 ? C.lila : C.iris, 0.55)
      return
    }
    const arriba = a < 0.78
    const u = (b + t * 0.18) % 1
    const x0 = 3.95, y0 = arriba ? 0.9 : -0.7
    const x = x0 + u * 3.0, y = y0 + (arriba ? 1 : -1) * Math.pow(u, 1.6) * 1.6
    set(o, x + (c - 0.5) * 0.15, y + (hash(i) - 0.5) * 0.15, 0, arriba ? C.menta : C.coral, 0.8 * (1 - u * 0.5))
  },

  estaciones(i, a, b, c, t, o) {
    const u = (b + t * 0.05) % 1
    const x = -7.2 + u * 14.4
    // las partículas se juntan en cada estación
    let y = ESTACIONES_Y + Math.sin(u * TAU * 2 + t) * 0.06
    let acerca = 0
    for (const sx of ESTACIONES_X) acerca = Math.max(acerca, Math.exp(-((x - sx) ** 2) / 0.08))
    const ancho = 0.16 + acerca * 0.35
    const col = mix(C.iris, C.coral, u)
    set(o, x, y + (c - 0.5) * ancho, (a - 0.5) * ancho, col, 0.7 + acerca * 0.5)
  },

  clasificar(i, a, b, c, t, o) {
    const u = (b + t * 0.12) % 1
    const k = a < 0.6 ? 'aptas' : a < 0.82 ? 'correccion' : 'promocion'
    const col = k === 'aptas' ? C.menta : k === 'correccion' ? C.ambar : C.lila
    const bin = BINS[k]
    if (u < 0.45) {
      // corriente de entrada (llega del taller)
      const v = u / 0.45
      set(o, -0.4 + v * 2.4, -0.35 + Math.sin(v * 6 + t) * 0.12 + (c - 0.5) * 0.3, (hash(i) - 0.5) * 0.3, mix(C.texto, col, v * v), 0.7)
    } else if (u < 0.75) {
      const v = (u - 0.45) / 0.3
      const sx = 2.0, sy = -0.35
      set(o, sx + (bin[0] - sx) * v, sy + (bin[1] - sy) * (1 - (1 - v) ** 2) + (c - 0.5) * 0.15, 0, col, 0.8)
    } else {
      bola(o, bin[0], bin[1], k === 'aptas' ? 0.55 : 0.42, c, hash(i * 3), hash(i * 5), col, t)
    }
  },

  prendas(i, a, b, c, t, o, extra) {
    // 36 cajas, 6 x 6. Con extra.faltan > 0, las últimas quedan apagadas.
    const k = i % 36
    const gx = k % 6, gy = Math.floor(k / 6)
    const cx = 1.6 + gx * 0.95, cy = 2.2 - gy * 0.9
    const faltan = extra?.faltan ?? 0
    const vacia = k >= 36 - faltan
    const s = 0.32
    const px = (a - 0.5) * s * 2, py = (b - 0.5) * s * 2, pz = (c - 0.5) * s * 2
    const r = Math.max(Math.abs(px), Math.abs(py), Math.abs(pz))
    const borde = r > s * 0.8 ? 1 : 0.35
    set(o, cx + px, cy + py, pz, vacia ? C.coral : C.menta, vacia ? 0.35 : borde)
  },

  triangulo(i, a, b, c, t, o) {
    const ks = ['tienda', 'admin', 'bodega']
    const cols = [C.ambar, C.lila, C.menta]
    if (a < 0.4) {
      const k = i % 3, p = TRIANGULO[ks[k]]
      bola(o, p[0], p[1], 0.42, b, c, hash(i), cols[k], t)
      return
    }
    const k = i % 3
    const p = TRIANGULO[ks[k]], q = TRIANGULO[ks[(k + 1) % 3]]
    const u = (b + t * 0.14) % 1
    set(o, p[0] + (q[0] - p[0]) * u + (c - 0.5) * 0.12, p[1] + (q[1] - p[1]) * u + (hash(i) - 0.5) * 0.12, 0, mix(cols[k], cols[(k + 1) % 3], u), 0.7)
  },

  barras(i, a, b, c, t, o) {
    const n = 12
    const k = i % n
    const alto = 0.9 + (Math.sin(k * 0.9 + 1.2) * 0.5 + 0.5) * 2.6 + k * 0.12
    const x = 0.6 + k * 0.58
    const y = -2.6 + b * alto
    set(o, x + (a - 0.5) * 0.36, y, (c - 0.5) * 0.36, mix(C.iris, C.menta, k / n), b > 0.97 ? 1.4 : 0.7)
  },

  calma(i, a, b, c, t, o) {
    const r = 3 + a * 9, th = b * TAU + t * 0.015 * (1 + a)
    set(o, Math.cos(th) * r, (c - 0.5) * 9, Math.sin(th) * r - 6, mix(C.iris, C.fondo2, a), 0.5)
  },

  carrete(i, a, b, c, t, o) {
    // hilo enrollado: hélice que gira
    const vueltas = 22
    const u = i / N
    const th = u * vueltas * TAU + t * 0.5
    const r = 1.55 + Math.sin(u * 40) * 0.04 + (a - 0.5) * 0.08
    const y = (u - 0.5) * 4.6
    set(o, 4.2 + Math.cos(th) * r, y, Math.sin(th) * r, mix(C.coral, C.ambar, u), 0.8)
  },

  camino(i, a, b, c, t, o) {
    const pasos = CAMINO
    const k = i % 3
    if (a < 0.45) {
      const p = pasos[k]
      bola(o, p[0], p[1], 0.4, b, c, hash(i), [C.iris, C.lila, C.menta][k], t)
      return
    }
    const u = (b + t * 0.1) % 1
    const p0 = pasos[0], p2 = pasos[2]
    const x = p0[0] + (p2[0] - p0[0]) * u
    const y = p0[1] + (p2[1] - p0[1]) * u + Math.sin(u * TAU * 1.5) * 0.25
    set(o, x + (c - 0.5) * 0.1, y + (hash(i) - 0.5) * 0.1, 0, mix(C.iris, C.menta, u), 0.6)
  },

  marco(i, a, b, c, t, o) {
    // un marco de pantalla que corre alrededor del texto de la demo
    const W = 5.6, H = 2.6, per = 2 * (2 * W + 2 * H)
    let d = ((b + t * 0.04) % 1) * per
    let x, y
    if (d < 2 * W) { x = -W + d; y = H } else if ((d -= 2 * W) < 2 * H) { x = W; y = H - d }
    else if ((d -= 2 * H) < 2 * W) { x = W - d; y = -H } else { d -= 2 * W; x = -W; y = -H + d }
    const j = a < 0.7 ? 0.05 : 0.5
    set(o, x + (c - 0.5) * j, y + (hash(i) - 0.5) * j, (a - 0.5) * 0.6, mix(C.iris, C.menta, (x + W) / (2 * W)), a < 0.7 ? 0.8 : 0.4)
  },

  convergir(i, a, b, c, t, o) {
    if (a < 0.3) { bola(o, 0, 0.2, 0.25 + 0.03 * Math.sin(t * 2), b, c, hash(i), C.lila, t, 1.4); return }
    const r = 1.2 + (a - 0.3) * 5.5
    const th = b * TAU + t * (0.9 / r)
    set(o, Math.cos(th) * r, 0.2 + Math.sin(th) * r * 0.32 + (c - 0.5) * 0.15, Math.sin(th) * r * 0.6 - 1, mix(C.iris2, C.ambar, (a - 0.3) / 0.7), 0.7)
  },
}

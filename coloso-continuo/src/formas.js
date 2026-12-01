import { RAYOS, R_CABEZA, anchoDe } from './marca.js'

/* ───────────────────────────────────────────────────────────────────
   DIEZ FORMAS PARA UN SOLO OBJETO

   Las mismas partículas recorren las diez etapas del circuito. Ninguna
   nace y ninguna muere. Cada forma reparte el total entre sus partes en
   proporción al área que ocupan, así la densidad se mantiene pareja.

   Caja normalizada: x e y viven cerca de [-1, 1], y crece hacia arriba.
   ─────────────────────────────────────────────────────────────────── */

/* Generador con semilla. La misma forma sale igual en cada arranque. */
function rng(semilla) {
  let s = semilla >>> 0 || 1
  return () => {
    s ^= s << 13; s >>>= 0
    s ^= s >> 17
    s ^= s << 5; s >>>= 0
    return s / 4294967296
  }
}

let a = rng(7)
const j = (g) => (a() - 0.5) * g

/* ── Primitivas. Cada una empuja n puntos en `out` ─────────────────── */

/** Segmento de (x1,y1) a (x2,y2) con grosor g. */
function L(out, n, x1, y1, x2, y2, g = 0.016) {
  for (let i = 0; i < n; i++) {
    const t = a()
    out.push([x1 + (x2 - x1) * t + j(g), y1 + (y2 - y1) * t + j(g)])
  }
}

/** Arco de centro (cx,cy), radio r, de a0 a a1 radianes. */
function A(out, n, cx, cy, r, a0, a1, g = 0.016) {
  for (let i = 0; i < n; i++) {
    const t = a0 + (a1 - a0) * a()
    out.push([cx + Math.cos(t) * r + j(g), cy + Math.sin(t) * r + j(g)])
  }
}

/** Rectángulo relleno. (x,y) es la esquina inferior izquierda. */
function F(out, n, x, y, w, h) {
  for (let i = 0; i < n; i++) out.push([x + a() * w, y + a() * h])
}

/** Contorno de rectángulo con esquinas redondeadas. */
function C(out, n, x, y, w, h, r, g = 0.016) {
  const rectos = 2 * (w - 2 * r) + 2 * (h - 2 * r)
  const curvas = 2 * Math.PI * r
  const total = rectos + curvas
  const nc = Math.round((n * curvas) / total)
  const nr = n - nc
  const lados = [
    [nr * (w - 2 * r), x + r, y, x + w - r, y],
    [nr * (w - 2 * r), x + r, y + h, x + w - r, y + h],
    [nr * (h - 2 * r), x, y + r, x, y + h - r],
    [nr * (h - 2 * r), x + w, y + r, x + w, y + h - r],
  ]
  for (const [peso, x1, y1, x2, y2] of lados) L(out, Math.round(peso / rectos), x1, y1, x2, y2, g)
  const q = Math.round(nc / 4), P = Math.PI
  A(out, q, x + r, y + r, r, P, P * 1.5, g)
  A(out, q, x + w - r, y + r, r, P * 1.5, P * 2, g)
  A(out, q, x + w - r, y + h - r, r, 0, P * 0.5, g)
  A(out, q, x + r, y + h - r, r, P * 0.5, P, g)
}

/** Reparte n puntos entre partes con peso. */
function partes(n, lista) {
  const out = []
  const total = lista.reduce((s, p) => s + p[0], 0)
  let usado = 0
  lista.forEach((p, i) => {
    const c = i === lista.length - 1 ? n - usado : Math.round((n * p[0]) / total)
    usado += c
    p[1](out, Math.max(0, c))
  })
  return out
}

/* ── 01 · Contacto. La burbuja del mensaje ─────────────────────────── */
const burbuja = (n) => partes(n, [
  [46, (o, c) => C(o, c, -0.86, -0.26, 1.72, 0.92, 0.24)],
  [7, (o, c) => { L(o, c / 2, -0.54, -0.26, -0.78, -0.62, 0.014); L(o, c / 2, -0.78, -0.62, -0.26, -0.26, 0.014) }],
  [16, (o, c) => F(o, c, -0.60, 0.40, 1.14, 0.075)],
  [13, (o, c) => F(o, c, -0.60, 0.19, 0.90, 0.075)],
  [9, (o, c) => F(o, c, -0.60, -0.02, 0.58, 0.075)],
])

/* ── 02 · Catálogo. Quince referencias en malla ────────────────────── */
const rejilla = (n) => partes(n, Array.from({ length: 15 }, (_, i) => [
  1, (o, c) => {
    const col = i % 5, fila = Math.floor(i / 5)
    C(o, c, -0.95 + col * 0.40, 0.28 - fila * 0.42, 0.30, 0.30, 0.07, 0.013)
  },
]))

/* ── 03 · Pedido. La curva de tallas ───────────────────────────────── */
const ALTOS = [0.34, 0.60, 0.94, 0.70, 0.38]
const curva = (n) => partes(n, [
  ...ALTOS.map((h, i) => [h * 3, (o, c) => F(o, c, -0.79 + i * 0.34, -0.45, 0.22, h)]),
  [1.4, (o, c) => L(o, c, -0.94, -0.49, 0.94, -0.49, 0.012)],
])

/* ── 04 · Cotización. El documento con su total ────────────────────── */
const hoja = (n) => partes(n, [
  [34, (o, c) => C(o, c, -0.56, -0.84, 1.12, 1.68, 0.08, 0.014)],
  [9, (o, c) => F(o, c, -0.38, 0.44, 0.76, 0.06)],
  [8, (o, c) => F(o, c, -0.38, 0.24, 0.62, 0.06)],
  [8, (o, c) => F(o, c, -0.38, 0.04, 0.70, 0.06)],
  [6, (o, c) => F(o, c, -0.38, -0.16, 0.44, 0.06)],
  [4, (o, c) => L(o, c, -0.38, -0.36, 0.38, -0.36, 0.010)],
  [16, (o, c) => F(o, c, 0.02, -0.62, 0.36, 0.14)],
])

/* ── 05 · Aceptación. El trazo de confirmación ─────────────────────── */
const visto = (n) => partes(n, [
  [34, (o, c) => L(o, c, -0.64, 0.04, -0.18, -0.46, 0.062)],
  [66, (o, c) => L(o, c, -0.18, -0.46, 0.68, 0.58, 0.062)],
])

/* ── 06 · Pago. El anillo cerrado ──────────────────────────────────── */
const anillo = (n) => partes(n, [
  [100, (o, c) => A(o, c, 0, -0.02, 0.72, 0, Math.PI * 2, 0.085)],
])

/* ── 07 · Preparación. Las prendas apiladas ────────────────────────── */
const pila = (n) => partes(n, [
  [1, (o, c) => F(o, c, -0.70, -0.55, 1.40, 0.26)],
  [1, (o, c) => F(o, c, -0.62, -0.15, 1.24, 0.26)],
  [1, (o, c) => F(o, c, -0.54, 0.25, 1.08, 0.26)],
])

/* ── 08 · Despacho. La ruta con su punta ───────────────────────────── */
function bezier(o, n, p0, p1, p2, g) {
  for (let i = 0; i < n; i++) {
    const t = a(), u = 1 - t
    o.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0] + j(g),
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1] + j(g),
    ])
  }
}
/** Triángulo relleno por coordenadas baricéntricas. */
function T(out, n, [x1, y1], [x2, y2], [x3, y3]) {
  for (let i = 0; i < n; i++) {
    let u = a(), v = a()
    if (u + v > 1) { u = 1 - u; v = 1 - v }
    out.push([x1 + u * (x2 - x1) + v * (x3 - x1), y1 + u * (y2 - y1) + v * (y3 - y1)])
  }
}

const ruta = (n) => partes(n, [
  [76, (o, c) => bezier(o, c, [-0.90, -0.40], [-0.05, 0.94], [0.72, -0.10], 0.030)],
  [24, (o, c) => T(o, c, [0.84, -0.26], [0.72, 0.24], [0.42, -0.06])],
])

/* ── 09 y 10 · El estallido de la marca ────────────────────────────── */
/* El logo medido cuelga hacia abajo: las piernas son el rayo más largo.
   Este desplazamiento lo centra en la caja sin tocar la geometría. */
const CENTRO = 0.15

function estallido(n, factor) {
  const out = []
  const anchos = RAYOS.map(anchoDe)
  const areas = RAYOS.map((ray, i) => (ray[1] * factor - R_CABEZA) * anchos[i])
  const total = areas.reduce((s, v) => s + v, 0)
  const acum = []
  let s = 0
  for (const v of areas) { s += v / total; acum.push(s) }

  const nCabeza = Math.floor(n * 0.13)
  for (let p = 0; p < n - nCabeza; p++) {
    const u = a()
    let i = 0
    while (i < acum.length - 1 && u > acum[i]) i++
    const [deg, largo] = RAYOS[i]
    const w0 = anchos[i]
    const th = (deg * Math.PI) / 180
    const dx = Math.cos(th), dy = -Math.sin(th)
    const t = Math.pow(a(), 0.82)
    const r0 = R_CABEZA + 0.025
    const rad = r0 + t * (largo * factor - r0)
    const medio = w0 * (1 - 0.86 * t) * 0.5
    let lat = a() * 2 - 1
    lat = Math.sign(lat) * Math.pow(Math.abs(lat), 0.7)
    out.push([dx * rad - dy * lat * medio, dy * rad + dx * lat * medio + CENTRO * factor])
  }
  for (let q = 0; q < nCabeza; q++) {
    if (q % 3 === 0) {
      const ra = Math.sqrt(a()) * (R_CABEZA * 0.62)
      const av = Math.PI * (0.02 + a() * 0.96)
      out.push([Math.cos(av) * ra, -Math.sin(av) * ra + CENTRO * factor])
    } else {
      const ang = a() * Math.PI * 2
      const rb = R_CABEZA * 0.86 + a() * (R_CABEZA * 0.19)
      out.push([Math.cos(ang) * rb, Math.sin(ang) * rb + CENTRO * factor])
    }
  }
  return out
}

const mediorayo = (n) => estallido(n, 0.66)
const logo = (n) => estallido(n, 1.0)

/* ── El recorrido ──────────────────────────────────────────────────── */
export const GENERADORES = [burbuja, rejilla, curva, hoja, visto, anillo, pila, ruta, mediorayo, logo]

/* Orden angular alrededor del centro. Da coherencia espacial entre
   formas: un punto que está a la izquierda sigue a la izquierda después
   de transformarse. Sin este orden la mezcla se lee como un revoltijo y
   se pierde la idea de un solo objeto. */
function ordenar(pts) {
  return pts.sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]))
}

/** Construye las diez nubes de N puntos cada una. */
export function construir(N) {
  a = rng(7)
  return GENERADORES.map((gen) => {
    const pts = ordenar(gen(N))
    const buf = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const p = pts[i] || [0, 0]
      buf[i * 3] = p[0]
      buf[i * 3 + 1] = p[1]
      buf[i * 3 + 2] = (a() - 0.5) * 0.10
    }
    return buf
  })
}

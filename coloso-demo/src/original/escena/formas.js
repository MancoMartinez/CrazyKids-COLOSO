import { RAYOS, R_CABEZA, anchoDe, colorEn, Y_MIN, Y_RANGO } from '../data/marca.js';

/* Generador con semilla: la misma forma sale igual en cada arranque,
   así el color de cada partícula no baila entre recargues. */
function rng(semilla) {
  let s = semilla >>> 0;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

/* ── 1. La figura del logo ───────────────────────────────────────── */
export function formaLogo(N, semilla = 7) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);

  const anchos = RAYOS.map(anchoDe);
  const areas = RAYOS.map((ray, i) => (ray[1] - R_CABEZA) * anchos[i]);
  const total = areas.reduce((a, b) => a + b, 0);
  const acum = [];
  let s = 0;
  for (const a of areas) {
    s += a / total;
    acum.push(s);
  }

  const nCabeza = Math.floor(N * 0.13);
  const nRayos = N - nCabeza;
  let k = 0;
  const set = (x, y, z) => {
    pos[k * 3] = x;
    pos[k * 3 + 1] = y;
    pos[k * 3 + 2] = z;
    k++;
  };

  for (let p = 0; p < nRayos; p++) {
    const u = r();
    let idx = 0;
    while (idx < acum.length - 1 && u > acum[idx]) idx++;
    const [deg, largo] = RAYOS[idx];
    const w0 = anchos[idx];
    const th = (deg * Math.PI) / 180;
    // La imagen tiene el eje Y hacia abajo; en three.js sube.
    const dx = Math.cos(th),
      dy = -Math.sin(th);
    let t = Math.pow(r(), 0.82);
    const r0 = R_CABEZA + 0.025;
    const rad = r0 + t * (largo - r0);
    const medio = w0 * (1 - 0.86 * t) * 0.5;
    let lat = r() * 2 - 1;
    lat = Math.sign(lat) * Math.pow(Math.abs(lat), 0.7);
    set(dx * rad - dy * lat * medio, dy * rad + dx * lat * medio, (r() - 0.5) * 0.05);
  }

  for (let q = 0; q < nCabeza; q++) {
    if (q % 3 === 0) {
      // Media luna de la cara
      const ra = Math.sqrt(r()) * (R_CABEZA * 0.62);
      const av = Math.PI * (0.02 + r() * 0.96);
      set(Math.cos(av) * ra, -Math.sin(av) * ra, (r() - 0.5) * 0.04);
    } else {
      const a = r() * Math.PI * 2;
      const rb = R_CABEZA * 0.86 + r() * (R_CABEZA * 0.19);
      set(Math.cos(a) * rb, Math.sin(a) * rb, (r() - 0.5) * 0.04);
    }
  }
  return pos;
}

/* Color fijo por partícula, tomado de su altura en la figura. La
   identidad cromática no cambia aunque la forma se transforme. */
export function coloresDe(posLogo, N) {
  const col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = posLogo[i * 3 + 1];
    const c = colorEn((y - Y_MIN) / Y_RANGO);
    col[i * 3] = c[0];
    col[i * 3 + 1] = c[1];
    col[i * 3 + 2] = c[2];
  }
  return col;
}

/* ── 2. El cruce: una banda que cae y otra que sube ──────────────── */
export function formaCruce(N, semilla = 11) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const cae = i % 2 === 0;
    const t = r();
    const ancho = (r() - 0.5) * 0.09;
    const x = cae ? -1.25 + t * 1.15 : 0.12 + t * 1.2;
    const y = cae ? 0.72 - t * 1.24 : -0.5 + t * 1.18;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y + ancho;
    pos[i * 3 + 2] = (r() - 0.5) * 0.16;
  }
  return pos;
}

/* ── 3. El canal: todo converge a un punto y sale como un chorro ── */
export function formaCanal(N, semilla = 23) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = Math.pow(r(), 0.7);
    const radio = 1.35 * (1 - t) + 0.02;
    const a = r() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * radio;
    pos[i * 3 + 1] = Math.sin(a) * radio * 0.62;
    pos[i * 3 + 2] = -1.1 + t * 2.1 + (r() - 0.5) * 0.08;
  }
  return pos;
}

/* ── 4. Las cuatro piezas del sistema ────────────────────────────── */
export function formaPiezas(N, semilla = 31) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);
  const centros = [
    [-0.78, 0.46],
    [0.78, 0.46],
    [-0.78, -0.46],
    [0.78, -0.46],
  ];
  for (let i = 0; i < N; i++) {
    const c = centros[i % 4];
    const a = r() * Math.PI * 2;
    const rad = Math.pow(r(), 0.55) * 0.36;
    pos[i * 3] = c[0] + Math.cos(a) * rad;
    pos[i * 3 + 1] = c[1] + Math.sin(a) * rad;
    pos[i * 3 + 2] = (r() - 0.5) * 0.22;
  }
  return pos;
}

/* ── 5. El embudo: siete escalones que bajan ─────────────────────── */
export function formaEmbudo(N, semilla = 41) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);
  const pasos = 7;
  for (let i = 0; i < N; i++) {
    const j = i % pasos;
    const t = j / (pasos - 1);
    const ancho = 1.25 * (1 - t * 0.78);
    pos[i * 3] = (r() - 0.5) * 2 * ancho;
    pos[i * 3 + 1] = 0.82 - t * 1.7 + (r() - 0.5) * 0.09;
    pos[i * 3 + 2] = (r() - 0.5) * 0.2;
  }
  return pos;
}

/* ── 6. Dispersión inicial ───────────────────────────────────────── */
export function formaDispersa(N, semilla = 3) {
  const r = rng(semilla);
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const rad = 2.4 + r() * 2.2;
    const th = r() * Math.PI * 2;
    const ph = Math.acos(2 * r() - 1);
    pos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = rad * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = rad * Math.cos(ph) - 1.2;
  }
  return pos;
}

/* Qué forma le toca a cada sección de la presentación. */
export const FORMA_POR_SECCION = {
  portada: 'logo',
  partida: 'logo',
  mercado: 'cruce',
  canal: 'canal',
  pdf: 'logo',
  sistema: 'piezas',
  circuito: 'embudo',
  roles: 'piezas',
  numero: 'embudo',
  falta: 'logo',
  fuentes: 'logo',
};

export function construir(nombre, N) {
  switch (nombre) {
    case 'orbita':
      return formaOrbita(N);
    case 'red':
      return formaRed(N);
    case 'cruce':
      return formaCruce(N);
    case 'canal':
      return formaCanal(N);
    case 'piezas':
      return formaPiezas(N);
    case 'embudo':
      return formaEmbudo(N);
    case 'dispersa':
      return formaDispersa(N);
    default:
      return formaLogo(N);
  }
}

export function formaOrbita(N) {
  const r = rng(73),
    pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2,
      b = r() * Math.PI * 2,
      radius = 1.02 + Math.cos(b) * 0.13;
    pos[i * 3] = Math.cos(a) * radius;
    pos[i * 3 + 1] = Math.sin(a) * radius * 0.64 + Math.sin(b) * 0.1;
    pos[i * 3 + 2] = Math.sin(a) * 0.45 + Math.sin(b) * 0.13;
  }
  return pos;
}
export function formaRed(N) {
  const r = rng(89),
    pos = new Float32Array(N * 3),
    nodes = [
      [-1, 0.6, 0],
      [1, 0.6, 0],
      [0, -0.75, 0.35],
      [0, 0.1, -0.7],
    ];
  for (let i = 0; i < N; i++) {
    const a = nodes[i % 4],
      b = nodes[((i % 4) + 1 + Math.floor(r() * 3)) % 4],
      t = r();
    for (let j = 0; j < 3; j++) pos[i * 3 + j] = a[j] + (b[j] - a[j]) * t + (r() - 0.5) * 0.055;
  }
  return pos;
}

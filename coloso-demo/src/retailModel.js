// Locales: artículos, listas de precios, clientes, remisiones con descuento manual, inventario por local y surtido desde Bodega.
// Reemplaza la parte de remisión de FacturPOS. La factura legal sigue en World Office y no se construye aquí.
import real from './data/real2026.js';
import { users, storeStaff } from './users.js';
import { lonaOut, warehousePeople } from './lonas.js';
const text = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 200;
const optText = (v) => v == null || (typeof v === 'string' && v.length <= 200);
const int = (v, max = 100000000) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const now = () => new Date().toISOString();
export const retailSizes = ['2', '4', '6', '8', '10', '12', '14', '16', '18'];
// Listas tomadas de FacturPOS (Lista P.1, P.2, P.3) y de World Office (listas con nombre de cliente).
export const baseLists = ['Detal', 'Mayorista 1', 'Mayorista 2'];
// Surtido base: 2 prendas por color de cada referencia. Es una guía, no una regla fija (reunión del 12 de noviembre de 2026).
// El inventario del local se lleva solo por referencia, así que la sugerencia parte de 2 y el local ajusta la cantidad.
export const baseStock = 2;
const A = (code, ref, name, prices) => ({ code: code || ref, ref, name, cost: 0, prices });
// Los tres locales se llaman Crazy Kids: dos en el C.C. Gran San y uno en el C.C. Visto.
const stores = () => [
  {
    id: '2281',
    name: 'Crazy Kids · Gran San 2281',
    place: 'C.C. Gran San Victorino · Local 2281',
    address: 'Cra. 10 No. 9-37 · Bogotá',
  },
  {
    id: '2265',
    name: 'Crazy Kids · Gran San 2265',
    place: 'C.C. Gran San Victorino · Local 2265',
    address: 'Cra. 10 No. 9-37 · Bogotá',
  },
  { id: 'visto', name: 'Crazy Kids · Visto', place: 'C.C. Visto', address: '' },
];
// Artículos y precios leídos de las pantallas y la tirilla del 11 de noviembre de 2026.
const photoArticles = () => [
  A('23208', 'F6248', 'FALDA SHORT JEAN RIGIDA', { 'Mayorista 1': 40000 }),
  A('23374', 'S6376', 'SHORT BORDADO SNOOPY', { 'Mayorista 1': 40000 }),
  A('23192', 'S6015', 'SHORT JEAN LICRADO FLOR BLANCA', { 'Mayorista 1': 39000 }),
  A('23180', 'F6247', 'FALDA SHORT RIG.BORDADA', { 'Mayorista 1': 40000 }),
  A('23272', 'F6201', 'FALDA PLIZADA', { 'Mayorista 1': 39000 }),
  A('', 'F6161', 'FALDA PLIZADA BORDADA CORAZONE', { 'Mayorista 1': 38000 }),
  A('', 'F6358', 'FALDA PLIZADA PAÑOLETA', { 'Mayorista 1': 38000 }),
  A('', 'F6244', 'FALDA CARGO TONOS HUMO-NEGRO', { 'Mayorista 1': 42000 }),
  A('', 'W6377', 'BERMUDA JEAN NIÑA', {
    Detal: 60000,
    'Mayorista 1': 43000,
    'Mayorista 2': 48000,
    Surtidor: 43000,
    'Héctor Gómez': 43000,
    Medellín: 43000,
    'Panty Jeans': 43500,
  }),
  A('023396', 'J6392', 'JEAN PALAZZO SNOOPY', { Detal: 85000, 'Mayorista 1': 49000, 'Mayorista 2': 54000 }),
  A('', 'X6194', 'CAMISETA NIÑO *35*', { 'Mayorista 1': 25000 }),
];
// Referencias y nombres del Excel CORTES 2026. Llegan sin precio: lo fijan Martha o Adiela.
function excelArticles(have) {
  const seen = new Set(have.flatMap((a) => [a.ref, a.code.toUpperCase()])),
    out = [];
  for (const c of real.cuts) {
    const ref = String(c.code || '')
      .trim()
      .toUpperCase();
    if (c.kind !== 'Principal' || !ref || ref.length > 40 || seen.has(ref)) continue;
    seen.add(ref);
    out.push({
      code: ref,
      ref,
      name:
        String(c.name || ref)
          .trim()
          .slice(0, 200) || ref,
      cost: 0,
      prices: {},
      source: 'Excel CORTES 2026',
    });
  }
  return out;
}
export function initialRetail() {
  const articles = photoArticles();
  return {
    version: 2,
    base: baseStock,
    stores: stores(),
    lists: [...baseLists, 'Surtidor', 'Héctor Gómez', 'Medellín', 'Panty Jeans'],
    articles: [...articles, ...excelArticles(articles)],
    stock: {},
    remissions: [],
    moves: [],
    clients: [],
    restocks: [],
  };
}
export function withRetail(s) {
  const r = s.retail;
  if (r?.version === 2) return s;
  if (r?.version !== 1) return { ...s, retail: initialRetail() };
  const id = (x) => (x === 'local-3' ? 'visto' : x);
  return {
    ...s,
    retail: {
      ...initialRetail(),
      lists: r.lists,
      articles: [...r.articles, ...excelArticles(r.articles)],
      stock: Object.fromEntries(Object.entries(r.stock).map(([k, v]) => [id(k), v])),
      remissions: r.remissions.map((x) => ({ ...x, storeId: id(x.storeId) })),
      moves: r.moves.map((x) => ({
        ...x,
        storeId: id(x.storeId),
        ...(x.toStoreId ? { toStoreId: id(x.toStoreId) } : {}),
      })),
    },
  };
}
export const findArticle = (r, key) => {
  const k = String(key || '')
    .trim()
    .toLowerCase();
  return k ? r.articles.find((a) => a.code.toLowerCase() === k || a.ref.toLowerCase() === k) : undefined;
};
export const storeStock = (r, storeId, ref) => r.stock[storeId]?.[ref] || 0;
export const sellable = (a) => Object.keys(a.prices).length > 0;
// Lo que le falta a un local para volver al surtido base, sin contar lo que ya pidió o va en camino.
export function storeNeeds(r, storeId) {
  const coming = {};
  for (const x of r.restocks)
    if (x.storeId === storeId && !['Recibido', 'Devuelto'].includes(x.status))
      for (const l of x.lines) coming[l.ref] = (coming[l.ref] || 0) + (x.status === 'Despachado' ? l.sent : l.qty);
  return r.articles
    .filter(sellable)
    .map((a) => {
      const stock = storeStock(r, storeId, a.ref);
      return {
        ref: a.ref,
        name: a.name,
        stock,
        coming: coming[a.ref] || 0,
        qty: r.base - stock - (coming[a.ref] || 0),
      };
    })
    .filter((l) => l.qty > 0);
}
// «6-8=1xt 10-16=2xt» significa una por talla de la 6 a la 8 y dos por talla de la 10 a la 16: 10 prendas.
// También se lee como en los talonarios: «2x talla», «4=2» (dos de la talla 4), «10-16 2xT» y «4-8/2» (dos por talla de la 4 a la 8).
export function parseCurve(value, sizes = retailSizes) {
  const parts = String(value || '')
    .toLowerCase()
    .replace(/(\d+(?:\s*-\s*\d+)?)\s+(\d+)\s*x\s*t(?:alla)?\b/g, '$1=$2')
    .replace(/\s*\/\s*/g, '=')
    .replace(/\s*([=-])\s*/g, '$1')
    .replace(/x\s*t(?:alla)?\b/g, '')
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (!parts.length) return null;
  const out = {};
  for (const part of parts) {
    const m = part.match(/^(\d+)(?:-(\d+))?=(\d+)$/);
    if (!m) return null;
    const a = sizes.indexOf(m[1]),
      b = m[2] ? sizes.indexOf(m[2]) : a;
    if (a < 0 || b < a || Number(m[3]) > 10000) return null;
    for (let i = a; i <= b; i++) out[sizes[i]] = (out[sizes[i]] || 0) + Number(m[3]);
  }
  return out;
}
// La rebaja en pesos y el porcentaje son manuales y son opciones separadas: una remisión lleva una u otra (reunión del 12 de noviembre de 2026).
export function saleTotals(lines, rebate = 0, discountPct = 0) {
  const subtotal = lines.reduce((n, l) => n + l.qty * l.price, 0),
    discount = Math.round((subtotal * discountPct) / 100);
  return {
    units: lines.reduce((n, l) => n + l.qty, 0),
    subtotal,
    discount,
    rebate,
    total: subtotal - discount - rebate,
  };
}
const clientKeys = ['name', 'legalName', 'taxId', 'phone', 'city', 'address'];
// Precios de 1.000 en 1.000 (tablero, 15 dic: «no manejan 24.500, solo de 1000 en 1000»). Antes era a 100 (3 dic).
// Redondea hacia arriba: 23.437 → 24.000. El valor sigue editable.
export const PRICE_STEP = 1000;
export const roundPrice = (n) => (Number.isFinite(n) && n > 0 ? Math.ceil(Math.round(n) / PRICE_STEP) * PRICE_STEP : 0);
// Ficha de costo por prenda (nota del tablero, 28 nov; etiquetas, marquillas, botones, taches, aplique y sublimación
// el 15 dic). La tela es promedio por prenda (metros) por valor del metro.
export const costParts = [
  ['confeccion', 'Confección'],
  ['tintoreria', 'Tintorería'],
  ['estampado', 'Estampado'],
  ['sublimacion', 'Sublimación'],
  ['bordado', 'Bordado'],
  ['caucho', 'Caucho'],
  ['terminacion', 'Terminación'],
  ['telaComplemento', 'Tela complemento'],
  ['forro', 'Forro'],
  ['cauchoOjalado', 'Caucho ojalado'],
  ['forroBolsillo', 'Forro de bolsillo'],
  ['etiquetas', 'Etiquetas'],
  ['marquillas', 'Marquillas'],
  ['botones', 'Botones'],
  ['taches', 'Taches'],
  ['aplique', 'Aplique'],
  ['cordon', 'Cordón'],
  ['otros1', 'Otros 1'],
  ['otros2', 'Otros 2'],
];
// Costos de maquila (tablero, 15 dic): la prenda llega hecha de la maquila externa; se le suma lo que pone CK.
export const maquilaParts = [
  ['maquila', 'Valor de la maquila por prenda'],
  ['etiquetas', 'Etiquetas'],
  ['marquillas', 'Marquillas'],
  ['botones', 'Botones'],
  ['taches', 'Taches'],
  ['aplique', 'Aplique'],
  ['cordon', 'Cordón'],
  ['otros1', 'Otros 1'],
  ['otros2', 'Otros 2'],
];
export const partsOf = (kind) => (kind === 'maquila' ? maquilaParts : costParts);
export function costOf(sheet) {
  if (!sheet) return { fabric: 0, cost: 0, price: 0 };
  const maquila = sheet.kind === 'maquila',
    fabric = maquila ? 0 : Math.round((sheet.avg || 0) * (sheet.fabricPrice || 0)),
    cost = fabric + partsOf(sheet.kind).reduce((n, [k]) => n + (sheet.parts?.[k] || 0), 0),
    price = roundPrice(cost * (1 + (sheet.margin || 0) / 100));
  return { fabric, cost, price };
}

export function retailReducer(state, action) {
  const r = state.retail,
    u = users.find((x) => x.id === action.user && x.role === action.role);
  if (!r || !u) return state;
  // Artículos, precios y listas: solo Martha o Adiela. Cada local registra únicamente lo de su propio local.
  const catalog = u.caps.includes('articles'),
    mine = (id) => u.role === 'store' && u.storeId === id,
    storeName = (id) => r.stores.find((s) => s.id === id)?.name;
  const commit = (next, message, production = state.production) => ({
    ...state,
    production,
    retail: next,
    history: [...state.history, { id: 'retail', actor: action.role, time: now(), text: `${message} · ${u.name}` }],
  });
  if (
    action.kind === 'RETAIL_LIST' &&
    catalog &&
    text(action.name) &&
    !r.lists.some((l) => l.toLowerCase() === action.name.trim().toLowerCase())
  )
    return commit({ ...r, lists: [...r.lists, action.name.trim()] }, `Lista de precios creada: ${action.name.trim()}.`);
  // Panel de Martha (15 dic): ventas y costos reales de un mes, y los supuestos de la simulación. Solo Administración
  // con permiso de artículos o pagos (Martha y Yazmín); contabilidad consulta.
  const panel = u.role === 'direction' && (u.caps.includes('articles') || u.caps.includes('payments'));
  if (action.kind === 'RETAIL_MONTH' && panel && /^\d{4}-(0[1-9]|1[0-2])$/.test(action.month || '')) {
    const monthly = { ...(r.monthly || {}) };
    if (action.remove) {
      if (!monthly[action.month]) return state;
      delete monthly[action.month];
      return commit({ ...r, monthly }, `Datos de ${action.month} borrados del panel.`);
    }
    if (!(int(action.sales, 1e12) && int(action.cost, 1e12)) || !optText(action.note)) return state;
    monthly[action.month] = {
      sales: action.sales,
      cost: action.cost,
      note: (action.note || '').trim(),
      by: u.name,
      at: now(),
    };
    return commit({ ...r, monthly }, `Ventas y costos de ${action.month} registrados en el panel.`);
  }
  if (action.kind === 'RETAIL_PANEL' && panel && action.settings && typeof action.settings === 'object') {
    const v = action.settings;
    const ok =
      int(v.price) &&
      v.price > 0 &&
      v.price <= 10000000 &&
      Number.isFinite(v.sold) &&
      v.sold >= 0 &&
      v.sold <= 100 &&
      Number.isFinite(v.costPct) &&
      v.costPct >= 0 &&
      v.costPct <= 100 &&
      Number.isSafeInteger(v.cash) &&
      Math.abs(v.cash) <= 1e12;
    if (!ok) return state;
    return commit(
      { ...r, panel: { price: v.price, sold: v.sold, costPct: v.costPct, cash: v.cash } },
      'Supuestos del panel actualizados.',
    );
  }
  if (action.kind === 'RETAIL_ARTICLE' && catalog) {
    const v = action.article;
    if (
      !v ||
      !text(v.ref) ||
      v.ref.length > 40 ||
      !text(v.name) ||
      !optText(v.code) ||
      !int(v.cost ?? 0) ||
      !v.prices ||
      typeof v.prices !== 'object'
    )
      return state;
    const prices = Object.fromEntries(Object.entries(v.prices).filter(([, n]) => n));
    if (!Object.entries(prices).every(([l, n]) => r.lists.includes(l) && int(n) && n > 0)) return state;
    const ref = v.ref.trim().toUpperCase(),
      code = (v.code || '').trim() || ref,
      old = r.articles.find((a) => a.ref === ref);
    if (r.articles.some((a) => a.ref !== ref && a.code.toLowerCase() === code.toLowerCase())) return state;
    // Foto del catálogo (tablero, 15 dic): miniatura JPEG o WebP, hasta 80 KB, para reconocer la referencia.
    const photo = v.photo === undefined ? old?.photo : v.photo;
    if (
      photo &&
      !(typeof photo === 'string' && /^data:image\/(jpeg|webp);base64,/.test(photo) && photo.length <= 110000)
    )
      return state;
    const article = { code, ref, name: v.name.trim(), cost: v.cost || 0, prices, ...(photo ? { photo } : {}) };
    return commit(
      { ...r, articles: old ? r.articles.map((a) => (a.ref === ref ? article : a)) : [article, ...r.articles] },
      `Artículo ${old ? 'actualizado' : 'creado'}: ${ref} ${article.name}.`,
    );
  }
  if (
    action.kind === 'RETAIL_COST_SHEET' &&
    catalog &&
    text(action.ref) &&
    action.sheet &&
    typeof action.sheet === 'object'
  ) {
    const ref = action.ref.trim().toUpperCase(),
      v = action.sheet,
      article = r.articles.find((a) => a.ref === ref);
    const kind = v.kind === 'maquila' ? 'maquila' : 'propia',
      parts = Object.fromEntries(partsOf(kind).map(([k]) => [k, Number(v.parts?.[k]) || 0]));
    if (
      !Object.values(parts).every((n) => int(n) && n <= 100000000) ||
      !(Number.isFinite(v.avg) && v.avg >= 0 && v.avg <= 100) ||
      !(int(v.fabricPrice ?? 0) && (v.fabricPrice ?? 0) <= 100000000) ||
      !(Number.isFinite(v.margin) && v.margin >= 0 && v.margin <= 500) ||
      (action.apply && (!article || !r.lists.includes(action.apply)))
    )
      return state;
    const sheet = {
        kind,
        parts,
        avg: kind === 'maquila' ? 0 : v.avg,
        fabricPrice: kind === 'maquila' ? 0 : v.fabricPrice || 0,
        margin: v.margin,
        by: u.name,
        at: now(),
      },
      { cost, price } = costOf(sheet),
      book = kind === 'maquila' ? 'maquilaSheets' : 'costSheets';
    const articles =
      action.apply && price > 0
        ? r.articles.map((a) => (a.ref === ref ? { ...a, cost, prices: { ...a.prices, [action.apply]: price } } : a))
        : r.articles;
    return commit(
      { ...r, articles, [book]: { ...(r[book] || {}), [ref]: sheet } },
      action.apply
        ? `Ficha de costo de ${ref}: costo ${cost}, precio ${price} aplicado a ${action.apply}.`
        : `Ficha de costo de ${ref} guardada: costo ${cost}, precio sugerido ${price}.`,
    );
  }
  if (action.kind === 'RETAIL_CLIENT' && (catalog || u.role === 'store' || u.role === 'sales')) {
    const v = action.client;
    if (!v || !text(v.name) || !clientKeys.every((k) => optText(v[k])) || (v.list && !r.lists.includes(v.list)))
      return state;
    const c = { ...Object.fromEntries(clientKeys.map((k) => [k, (v[k] || '').trim()])), list: v.list || '' },
      old = v.id ? r.clients.find((x) => x.id === v.id) : null;
    if (v.id && !old) return state;
    if (
      r.clients.some(
        (x) => x.id !== v.id && (x.name.toLowerCase() === c.name.toLowerCase() || (c.taxId && x.taxId === c.taxId)),
      )
    )
      return state;
    return commit(
      {
        ...r,
        clients: old
          ? r.clients.map((x) => (x.id === old.id ? { ...c, id: old.id } : x))
          : [...r.clients, { ...c, id: `CL-${r.clients.length + 1}` }],
      },
      `Cliente ${old ? 'actualizado' : 'creado'}: ${c.name}.`,
    );
  }
  if (action.kind === 'RETAIL_MOVE') {
    const m = action.move;
    if (
      !m ||
      !mine(m.storeId) ||
      !['Entrada', 'Salida', 'Traslado'].includes(m.type) ||
      !r.articles.some((a) => a.ref === m.ref) ||
      !int(m.qty, 100000) ||
      m.qty < 1 ||
      !optText(m.note)
    )
      return state;
    if (m.type === 'Traslado' && (!r.stores.some((s) => s.id === m.toStoreId) || m.toStoreId === m.storeId))
      return state;
    if (m.type !== 'Entrada' && m.qty > storeStock(r, m.storeId, m.ref)) return state;
    const stock = {
      ...r.stock,
      [m.storeId]: {
        ...r.stock[m.storeId],
        [m.ref]: storeStock(r, m.storeId, m.ref) + (m.type === 'Entrada' ? m.qty : -m.qty),
      },
    };
    if (m.type === 'Traslado')
      stock[m.toStoreId] = { ...stock[m.toStoreId], [m.ref]: (stock[m.toStoreId]?.[m.ref] || 0) + m.qty };
    const move = {
      id: `MOV-${r.moves.length + 1}`,
      at: now(),
      type: m.type,
      storeId: m.storeId,
      ref: m.ref,
      qty: m.qty,
      note: (m.note || '').trim(),
      ...(m.type === 'Traslado' ? { toStoreId: m.toStoreId } : {}),
    };
    return commit(
      { ...r, stock, moves: [...r.moves, move] },
      `${m.type} de ${m.qty} ${m.ref} en ${storeName(m.storeId)}.`,
    );
  }
  if (action.kind === 'RETAIL_SALE') {
    const v = action.sale,
      store = r.stores.find((s) => s.id === v?.storeId);
    if (
      !v ||
      !store ||
      !mine(store.id) ||
      !r.lists.includes(v.list) ||
      !text(v.seller) ||
      !v.client ||
      !['name', 'taxId', 'phone', 'address'].every((k) => optText(v.client[k])) ||
      !Array.isArray(v.lines) ||
      !v.lines.length ||
      v.lines.length > 100 ||
      !int(v.rebate ?? 0) ||
      typeof (v.discountPct ?? 0) !== 'number' ||
      !((v.discountPct >= 0 && v.discountPct <= 100) || v.discountPct == null) ||
      !optText(v.note)
    )
      return state;
    const lines = [];
    for (const l of v.lines) {
      const a = r.articles.find((x) => x.ref === l.ref),
        price = a?.prices[v.list];
      if (!a || !price || !int(l.qty, 100000) || l.qty < 1 || !optText(l.curve)) return state;
      lines.push({
        code: a.code,
        ref: a.ref,
        name: a.name,
        qty: l.qty,
        price,
        ...(l.curve?.trim() ? { curve: l.curve.trim() } : {}),
      });
    }
    if ((v.rebate || 0) > 0 && (v.discountPct || 0) > 0) return state;
    // Rebaja o descuento: sin llave desde el 15 de diciembre («Quitar la llave de las rebajas», tablero). La remisión
    // guarda quién la hizo, así que la rebaja queda a la vista en Cuentas y remisiones.
    const totals = saleTotals(lines, v.rebate || 0, v.discountPct || 0);
    if (totals.total < 0) return state;
    const number = r.remissions.filter((x) => x.storeId === store.id).length + 1,
      id = `${store.id}-${String(number).padStart(6, '0')}`;
    const stock = { ...r.stock, [store.id]: { ...r.stock[store.id] } };
    for (const l of lines) stock[store.id][l.ref] = (stock[store.id][l.ref] || 0) - l.qty;
    const remission = {
      id,
      number,
      storeId: store.id,
      at: now(),
      list: v.list,
      seller: v.seller.trim(),
      client: Object.fromEntries(['name', 'taxId', 'phone', 'address'].map((k) => [k, (v.client[k] || '').trim()])),
      lines,
      discountPct: v.discountPct || 0,
      note: (v.note || '').trim(),
      ...totals,
    };
    return commit(
      { ...r, stock, remissions: [...r.remissions, remission] },
      `Remisión ${id} por ${totals.total} COP en ${store.name}.`,
    );
  }
  // Surtido: una persona del local lo pide, la administración de locales lo aprueba, Bodega lo despacha en lonas y el local cuenta al recibir.
  // Las tallas son opcionales y solo orientan a Bodega: el inventario del local sigue por referencia.
  if (
    action.kind === 'RETAIL_RESTOCK_REQUEST' &&
    mine(action.storeId) &&
    optText(action.note) &&
    storeStaff.includes(action.requestedBy) &&
    (action.urgent == null || typeof action.urgent === 'boolean')
  ) {
    // Sin líneas, pide lo sugerido. Con líneas, el local ajusta cantidades, colores y tallas.
    let lines = storeNeeds(r, action.storeId).map((l) => ({
      ref: l.ref,
      name: l.name,
      qty: l.qty,
      colors: '',
      curve: '',
      sent: 0,
    }));
    if (action.lines) {
      if (
        !Array.isArray(action.lines) ||
        action.lines.length > 300 ||
        new Set(action.lines.map((l) => l?.ref)).size !== action.lines.length
      )
        return state;
      lines = [];
      for (const l of action.lines) {
        const a = r.articles.find((x) => x.ref === l.ref);
        if (!a || !sellable(a) || !int(l.qty, 1000) || l.qty < 1 || !optText(l.colors) || !optText(l.curve))
          return state;
        const curve = (l.curve || '').trim(),
          q = curve ? parseCurve(curve) : null;
        if (curve && (!q || Object.values(q).reduce((a, b) => a + b, 0) !== l.qty)) return state;
        lines.push({ ref: a.ref, name: a.name, qty: l.qty, colors: (l.colors || '').trim(), curve, sent: 0 });
      }
    }
    if (!lines.length) return state;
    const id = `SUR-${r.restocks.length + 1}`;
    return commit(
      {
        ...r,
        restocks: [
          ...r.restocks,
          {
            id,
            storeId: action.storeId,
            status: 'Por aprobar',
            at: now(),
            requestedBy: action.requestedBy,
            urgent: !!action.urgent,
            note: (action.note || '').trim(),
            lines,
          },
        ],
      },
      `Surtido ${id} pedido por ${action.requestedBy} desde ${storeName(action.storeId)}${action.urgent ? ' · despacho inmediato' : ''}.`,
    );
  }
  if (['RETAIL_RESTOCK_APPROVE', 'RETAIL_RESTOCK_REJECT'].includes(action.kind) && u.caps.includes('approveRestock')) {
    const x = r.restocks.find((q) => q.id === action.id);
    if (!x || x.status !== 'Por aprobar') return state;
    if (action.kind === 'RETAIL_RESTOCK_APPROVE')
      return commit(
        {
          ...r,
          restocks: r.restocks.map((q) =>
            q.id === x.id ? { ...x, status: 'Pedido', approvedBy: u.name, approvedAt: now() } : q,
          ),
        },
        `Surtido ${x.id} aprobado para Bodega.`,
      );
    if (!text(action.reason)) return state;
    return commit(
      {
        ...r,
        restocks: r.restocks.map((q) =>
          q.id === x.id ? { ...x, status: 'Devuelto', rejectedBy: u.name, rejectReason: action.reason.trim() } : q,
        ),
      },
      `Surtido ${x.id} devuelto al local: ${action.reason.trim()}.`,
    );
  }
  // Bodega despacha: quién saca las referencias, cuántas lonas y, por cada referencia incompleta, qué faltó.
  if (action.kind === 'RETAIL_RESTOCK_SHIP' && u.role === 'warehouse') {
    const x = r.restocks.find((q) => q.id === action.id),
      sent = action.sent,
      missing = action.missing || {};
    if (
      !x ||
      x.status !== 'Pedido' ||
      !sent ||
      typeof sent !== 'object' ||
      typeof missing !== 'object' ||
      !warehousePeople.includes(action.by) ||
      !int(action.lonas, 999) ||
      action.lonas < 1
    )
      return state;
    const lines = x.lines.map((l) => ({
      ...l,
      sent: sent[l.ref] ?? 0,
      missing: (sent[l.ref] ?? 0) < l.qty ? String(missing[l.ref] || '').trim() : '',
    }));
    if (
      !lines.every((l) => int(l.sent) && l.sent <= l.qty && (l.sent === l.qty || text(l.missing))) ||
      !lines.some((l) => l.sent > 0)
    )
      return state;
    return commit(
      {
        ...r,
        restocks: r.restocks.map((q) =>
          q.id === x.id
            ? { ...x, status: 'Despachado', shippedAt: now(), shippedBy: action.by, lonas: action.lonas, lines }
            : q,
        ),
      },
      `Surtido ${x.id} despachado a ${storeName(x.storeId)} en ${action.lonas} ${action.lonas === 1 ? 'lona' : 'lonas'}.`,
      lonaOut(state.production, action.lonas, `Surtido ${x.id} · ${storeName(x.storeId)}`, action.by),
    );
  }
  // El local cuenta lo que llegó. Entra al inventario lo contado, y una diferencia con lo despachado lleva nota.
  if (action.kind === 'RETAIL_RESTOCK_RECEIVE') {
    const x = r.restocks.find((q) => q.id === action.id);
    if (
      !x ||
      x.status !== 'Despachado' ||
      !mine(x.storeId) ||
      (action.by != null && !storeStaff.includes(action.by)) ||
      !optText(action.note)
    )
      return state;
    const counted = action.received || {};
    if (typeof counted !== 'object') return state;
    const lines = x.lines.map((l) => ({ ...l, received: counted[l.ref] ?? l.sent }));
    if (!lines.every((l) => int(l.received, 1000))) return state;
    const diff = lines.some((l) => l.received !== l.sent);
    if (diff && !text(action.note)) return state;
    const stock = { ...r.stock, [x.storeId]: { ...r.stock[x.storeId] } },
      moves = [...r.moves];
    for (const l of lines)
      if (l.received > 0) {
        stock[x.storeId][l.ref] = (stock[x.storeId][l.ref] || 0) + l.received;
        moves.push({
          id: `MOV-${moves.length + 1}`,
          at: now(),
          type: 'Surtido',
          storeId: x.storeId,
          ref: l.ref,
          qty: l.received,
          note: x.id,
        });
      }
    return commit(
      {
        ...r,
        stock,
        moves,
        restocks: r.restocks.map((q) =>
          q.id === x.id
            ? {
                ...x,
                status: 'Recibido',
                receivedAt: now(),
                receivedBy: action.by || '',
                receiveNote: (action.note || '').trim(),
                lines,
              }
            : q,
        ),
      },
      `Surtido ${x.id} recibido en ${storeName(x.storeId)}${diff ? ' con diferencias' : ''}.`,
    );
  }
  return state;
}

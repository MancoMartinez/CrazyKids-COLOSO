import { colorKey, lineKey, identifyLines, colorDelta } from './colorInventory.js';
import { initialProduction, productionReducer, upgradeProduction } from './productionModel.js';
import { withRetail, retailReducer, parseCurve } from './retailModel.js';
import { userById, authorized } from './users.js';
import { lonaOut, warehousePeople } from './lonas.js';
import { matchRef } from './clientFormats.js';
export { warehousePeople };
export const curveFromText = (value) => {
  const q = parseCurve(value, sizes);
  return q && { ...curve(), ...q };
};
export const sizes = ['2', '4', '6', '8', '10', '12', '14', '16'];
export const curve = (n = 0) => Object.fromEntries(sizes.map((s) => [s, n]));
export const sum = (values) => Object.values(values).reduce((a, b) => a + b, 0);
export const catalog = [
  {
    ref: 'J2530',
    name: 'Prenda terminada · bordado',
    price: 39000,
    location: 'Por ubicar',
    base: 'Base corte 28',
    cut: '28',
    kind: 'shirt',
  },
  {
    ref: 'J20901',
    name: 'Prenda terminada · aplique',
    price: 39000,
    location: 'Por ubicar',
    base: 'Base corte 28',
    cut: '28',
    kind: 'shirt',
  },
  {
    ref: 'X6311',
    name: 'Camiseta niño',
    price: 25000,
    location: 'A-01 · Camisetas',
    base: 'X6311',
    cut: 'Por vincular',
    kind: 'shirt',
  },
  {
    ref: 'X6312',
    name: 'Camiseta niño',
    price: 25000,
    location: 'A-02 · Camisetas',
    base: 'X6312',
    cut: 'Por vincular',
    kind: 'shirt',
  },
  {
    ref: 'S6207',
    name: 'Prenda S6207',
    price: 39000,
    location: 'B-03 · Referencias S',
    base: 'Por validar',
    cut: 'Por vincular',
    kind: 'package',
  },
  {
    ref: 'S6226',
    name: 'Short niña licrado · bordado',
    price: 39000,
    location: 'B-04 · Shorts',
    base: 'S5427',
    cut: '349',
    kind: 'shorts',
  },
  {
    ref: 'F6161',
    name: 'Falda pliegues · bordado',
    price: 39000,
    location: 'C-01 · Faldas',
    base: 'F6161',
    cut: '592',
    kind: 'skirt',
  },
];
export const roles = {
  sales: {
    name: 'Adiela',
    label: 'Ventas',
    home: 'sales',
    description: 'Toma pedidos, consulta referencias y entrega la copia al cliente.',
  },
  admin: {
    name: 'Producción',
    label: 'Corte y producción',
    home: 'admin',
    description: 'Controla cortes, asignaciones, terminación y cuentas de proveedores.',
  },
  warehouse: {
    name: 'Equipo de Bodega',
    label: 'Bodega',
    home: 'warehouse',
    description: 'Recibe tareas autorizadas y empaca con una guía por talla.',
  },
  store: {
    name: 'Locales',
    label: 'Locales',
    home: 'store',
    description: 'Remisiones con tirilla, artículos, listas de precios e inventario de los tres locales.',
  },
  storeadmin: {
    name: 'Administración de locales',
    label: 'Administración de locales',
    home: 'storeadmin',
    description: 'Aprueba los pedidos de surtido de los locales antes de que lleguen a Bodega.',
  },
  design: {
    name: 'Diseño',
    label: 'Diseño',
    home: 'design',
    description: 'Comunica a Ventas las actualizaciones del catálogo.',
  },
  direction: {
    name: 'Martha y contabilidad',
    label: 'Administración',
    home: 'direction',
    description: 'Visión general: costos, inventarios, cuentas y el estado de todas las áreas.',
  },
};
export const permissions = {
  sales: [
    'DRAFT',
    'SUBMIT',
    'EDIT_RETURNED',
    'ASSIGN',
    'AUTHORIZE',
    'RETURN',
    'NOTE',
    'URGENT',
    'CLIENT_FORMAT',
    'PAYMENT',
    'PAYMENT_VOID',
    'PRICE_OVERRIDE',
    'DESIGN_NOTE',
    'DESIGN_REPLY',
    'DESIGN_STATUS',
  ],
  design: ['DESIGN_NOTE', 'DESIGN_REPLY', 'DESIGN_STATUS'],
  admin: [],
  direction: ['PAYMENT', 'PAYMENT_VOID'],
  store: [],
  storeadmin: [],
  warehouse: ['PACK', 'SHIP', 'ISSUE', 'LOCATION', 'PACK_NOTE', 'CLASSIFY_COLOR', 'NOTE', 'PICKER'],
};
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
export function newLine(ref, quantity = 0) {
  const p = catalog.find((p) => p.ref === ref);
  return { ...p, quantities: curve(quantity), packed: curve(0), color: 'Por confirmar', notes: '' };
}
export function blankDraft() {
  return {
    date: today(),
    client: '',
    administrator: '',
    city: '',
    address: '',
    taxId: '',
    phone: '',
    notes: '',
    urgent: false,
    deliveryDate: '',
    branches: [],
    lines: [newLine('X6311')],
  };
}
// Despacho inmediato primero; después, la fecha de entrega al cliente más cercana.
export function queueOrder(a, b) {
  return (
    (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) ||
    (a.deliveryDate || '9999').localeCompare(b.deliveryDate || '9999') ||
    String(a.id).localeCompare(String(b.id))
  );
}
export const daysLeft = (date) => (date ? Math.round((Date.parse(date) - Date.parse(today())) / 86400000) : null);
export const deliveryText = (date) => {
  const d = daysLeft(date);
  return d == null
    ? ''
    : d < 0
      ? `Entrega vencida hace ${-d} ${-d === 1 ? 'día' : 'días'}`
      : d === 0
        ? 'Entrega hoy'
        : `Entrega en ${d} ${d === 1 ? 'día' : 'días'} · ${date}`;
};
// Un pedido para varias tiendas del mismo cliente: una sola orden y un solo cobro; empaque y despacho por tienda.
export const branchesOf = (o) => (Array.isArray(o.branches) && o.branches.length > 1 ? o.branches : []);
export const branchName = (o, id) => branchesOf(o).find((b) => b.id === id)?.name || '';
export const branchDone = (o, id) => !!o.shipments?.[id];
// Pedir por unidades: reparte el total entre las tallas con inventario disponible, una prenda por talla en cada vuelta.
// Lo que ya tienen otras líneas del mismo borrador (misma referencia y color) no se vuelve a contar.
export function levelUnits(s, lines, line, units, from, to) {
  const range = sizes.filter((z) => (!from || Number(z) >= Number(from)) && (!to || Number(z) <= Number(to)));
  const other = (size) =>
    lines
      .filter((l) => lineKey(l) !== lineKey(line) && l.ref === line.ref && colorKey(l.color) === colorKey(line.color))
      .reduce((n, l) => n + (l.quantities[size] || 0), 0);
  const left = Object.fromEntries(range.map((z) => [z, Math.max(0, available(s, line.ref, z, line.color) - other(z))]));
  const quantities = curve(0);
  let placed = 0;
  while (placed < units) {
    let moved = false;
    for (const z of range) {
      if (placed >= units) break;
      if (left[z] > quantities[z]) {
        quantities[z]++;
        placed++;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return { quantities, placed, missing: units - placed };
}
export function exampleDraft() {
  return {
    ...blankDraft(),
    client: 'Intermoda · ejemplo',
    administrator: 'Contacto de ejemplo',
    city: 'Montería',
    address: 'Dirección de entrega de ejemplo · local 1',
    notes: 'Datos de demostración. Cantidades y destino por confirmar.',
    lines: [newLine('X6311', 2), newLine('X6312', 1)],
  };
}
export const orderUnits = (o) => o.lines.reduce((n, l) => n + sum(l.quantities), 0);
export const packedUnits = (o) => o.lines.reduce((n, l) => n + sum(l.packed), 0);
export const orderTotal = (o) => o.lines.reduce((n, l) => n + sum(l.quantities) * l.price, 0);
// Pagos de clientes mayoristas 50/50 (Juan, 3 de diciembre): abono del 50 % y saldo, con seguimiento de cada pago.
export const designKinds = [
  'Referencia nueva',
  'Cambio de foto',
  'Cambio de color o tallas',
  'Retirar del catálogo',
  'Otro',
];
export const designStatuses = ['Pendiente', 'En revisión', 'Publicado en el catálogo'];
export const orderPaid = (o) => (o.payments || []).filter((x) => !x.voided).reduce((n, x) => n + x.amount, 0);
export function paymentState(o) {
  const total = orderTotal(o),
    paid = orderPaid(o),
    half = Math.ceil(total / 2);
  return {
    total,
    paid,
    half,
    due: Math.max(0, total - paid),
    label:
      paid >= total && total > 0
        ? 'Pagado'
        : paid >= half && paid > 0
          ? 'Abono 50 % recibido'
          : paid > 0
            ? 'Abono parcial'
            : 'Sin abono',
  };
}
function baseOperations() {
  return {
    version: 2,
    stock: { S6207: curve(12), X6311: curve(10), X6312: curve(10), S6226: curve(78), F6161: curve(0) },
    draft: blankDraft(),
    orders: [
      {
        id: '872',
        client: 'Cliente del pedido 872',
        seller: 'Por confirmar',
        ref: 'S6207',
        quantities: curve(2),
        price: 0,
        source: 'Hoja 7044 · cliente y cantidades ilustrativos',
      },
      {
        id: '401',
        client: 'Cliente del pedido 401',
        seller: 'Por confirmar',
        ref: 'S6207',
        quantities: curve(3),
        price: 0,
        source: 'Hoja 7044 · cliente y cantidades ilustrativos',
      },
      {
        id: '0624',
        client: 'Intermoda · por confirmar',
        seller: 'Adiela',
        ref: 'X6311',
        quantities: curve(2),
        price: 25000,
        source: 'Orden 7043 · una línea; cantidades ilustrativas',
      },
    ].map((o) => ({
      id: o.id,
      client: o.client,
      seller: o.seller,
      source: o.source,
      date: '2026-09-11',
      city: o.id === '0624' ? 'Montería' : 'Por confirmar',
      address: '',
      administrator: '',
      taxId: '',
      phone: '',
      notes: '',
      status: 'En revisión',
      instructions: '',
      destination: '',
      packages: 0,
      issue: '',
      lines: [{ ...newLine(o.ref), price: o.price, quantities: o.quantities }],
    })),
    workshop: {
      ref: 'F6161',
      cut: '592',
      supplier: 'Gonzalo Rodríguez',
      planned: { 4: 86, 6: 86, 8: 86, 10: 86, 12: 86, 14: 86, 16: 86 },
      received: null,
      bill: null,
    },
    history: [],
  };
}
// The examples are added once, including to saved demos, without replacing existing orders or drafts.
export function initialOperations() {
  return withCatalogArticles(withRetail(withColors(withExamples(baseOperations()))));
}
// Las referencias con inventario en Bodega también existen en Artículos y precios, sin precio hasta que Martha o Adiela lo fijen.
function withCatalogArticles(s) {
  const missing = catalog.filter(
    (p) => !s.retail.articles.some((a) => a.ref === p.ref || a.code.toLowerCase() === p.ref.toLowerCase()),
  );
  return missing.length
    ? {
        ...s,
        retail: {
          ...s.retail,
          articles: [
            ...s.retail.articles,
            ...missing.map((p) => ({
              code: p.ref,
              ref: p.ref,
              name: p.name,
              cost: 0,
              prices: {},
              source: 'Catálogo de Bodega · ilustrativo',
            })),
          ],
        },
      }
    : s;
}
// La orden de pedido toma el precio de Artículos y precios en la lista del cliente (Mayorista 1 si no tiene).
// Sin precio fijado, conserva el valor ilustrativo del catálogo y lo marca así.
export const priceFor = (s, ref, list) => {
  const p = s.retail?.articles.find((a) => a.ref === ref)?.prices?.[list];
  return Number.isSafeInteger(p) && p > 0 ? p : null;
};
export function repriceDraft(s, d) {
  const list = d.list && s.retail?.lists.includes(d.list) ? d.list : 'Mayorista 1';
  return {
    ...d,
    list,
    lines: (d.lines || []).map((l) => {
      // Precio cambiado con la llave de Martha: se conserva aunque cambie la lista.
      if (l.override && Number.isSafeInteger(l.override.price) && l.override.price > 0)
        return { ...l, price: l.override.price, priceList: 'Autorizado por Martha' };
      const p = priceFor(s, l.ref, list);
      return p
        ? { ...l, price: p, priceList: list }
        : { ...l, price: catalog.find((c) => c.ref === l.ref)?.price ?? l.price, priceList: '' };
    }),
  };
}
// Pedido que llega en el documento del cliente: una tienda por columna, una línea por referencia y tienda.
// Con tallas (hoja transcrita) se respetan; con un total por tienda, se nivela según el inventario disponible.
export function draftFromDocument(s, doc, stores, client = {}) {
  const refs = catalog.map((p) => p.ref),
    use = stores.filter((x) => x.include !== false && doc.rows.some((r) => (r.qty[x.name] || 0) > 0));
  const multi = use.length > 1,
    branches = use.map((x, i) => ({
      id: `T${i + 1}`,
      name: x.label || x.name,
      city: x.city || '',
      address: x.address || '',
    }));
  let lines = [];
  const unmatched = [],
    short = [],
    guessed = [];
  for (const row of doc.rows) {
    const m = matchRef(row.ref, refs);
    if (!m.ref) {
      unmatched.push({
        ref: row.ref,
        description: row.description,
        units: row.units,
        why: m.ambiguous ? `coincide con ${m.ambiguous.join(', ')}` : 'sin inventario en COLOSO',
      });
      continue;
    }
    if (m.guessed) guessed.push(`${row.ref} → ${m.ref}`);
    use.forEach((st, i) => {
      const n = row.qty[st.name] || 0;
      if (!n) return;
      const line = {
        ...newLine(m.ref),
        id: `line-${lines.length + 1}`,
        notes: row.notes || '',
        ...(multi ? { branch: branches[i].id } : {}),
      };
      if (row.curves?.[st.name]) {
        lines.push({ ...line, quantities: { ...curve(), ...row.curves[st.name] } });
        return;
      }
      const r = levelUnits(s, lines, line, n, row.from, row.to);
      if (r.missing) short.push(`${m.ref} · ${branches[i].name}: faltan ${r.missing} de ${n}`);
      if (r.placed)
        lines.push({
          ...line,
          quantities: r.quantities,
          notes: [row.notes, `Pidió ${n} unidades${r.missing ? `; hay ${r.placed}` : ''}`].filter(Boolean).join(' · '),
        });
    });
  }
  const head = [
    doc.notes,
    doc.date && `Fecha del documento: ${doc.date}`,
    doc.deliveryStart && `Entrega inicial: ${doc.deliveryStart}`,
    unmatched.length && `Referencias del documento sin inventario en COLOSO: ${unmatched.map((u) => u.ref).join(', ')}`,
    short.length && `Sin inventario suficiente: ${short.join('; ')}`,
  ]
    .filter(Boolean)
    .join('\n');
  const draft = {
    ...blankDraft(),
    client: client.name || doc.client || '',
    city: client.city || (multi ? 'Varias' : use[0]?.city || ''),
    address: client.address || (multi ? 'Varias tiendas' : use[0]?.address || ''),
    taxId: client.taxId || '',
    phone: client.phone || '',
    list: client.list || 'Mayorista 1',
    deliveryDate: doc.deliveryDate || '',
    branches: multi ? branches : [],
    notes: head.slice(0, 1000),
    source: `Documento del cliente · ${doc.kind}`,
    lines,
  };
  return { draft: repriceDraft(s, draft), unmatched, short, guessed };
}
// Formato de cada cliente: qué documento manda y cómo se llaman y dónde quedan sus tiendas. Se reutiliza en el siguiente pedido.
export const formatKey = (name) =>
  String(name || '')
    .trim()
    .toLocaleLowerCase('es');
// Datos para el en vivo de Ventas: los mismos de la demo, con X6311 clasificada en azul y rosa para empacar por color.
export function liveSalesOperations() {
  let s = initialOperations();
  for (const size of sizes)
    for (const color of ['Azul', 'Rosa'])
      s = operationsReducer(s, { role: 'warehouse', kind: 'CLASSIFY_COLOR', ref: 'X6311', size, color, quantity: 5 });
  return { ...s, draft: { ...blankDraft(), list: 'Mayorista 1' } };
}
function withExamples(state) {
  if (state.examplesVersion === 1) return withDistributionExamples(state);
  const make = (id, ref, qty, status, client) => ({
    ...exampleDraft(),
    id,
    seller: 'Adiela',
    client,
    status,
    source: 'Ejercicio de reunión · datos simulados',
    example: true,
    city: 'Montería',
    destination: 'Destino de ejemplo · local 1',
    instructions: 'Separar por talla y rotular cada paquete.',
    packages: status === 'Despachado' ? 1 : 0,
    issue: '',
    lines: [newLine(ref, qty)],
  });
  const pending = make('DEMO-872', 'S6207', 2, 'En empaque', 'Pedido 872 · ejemplo');
  const partial = make('DEMO-402', 'S6226', 1, 'En empaque', 'Pedido 402 · ejemplo');
  partial.lines[0].packed['4'] = 1;
  partial.lines[0].packed['6'] = 1;
  partial.status = 'Incompleto';
  partial.issue = 'Ejemplo: revisar las prendas restantes antes de despachar.';
  const shipped = make('DEMO-401', 'S6207', 1, 'Despachado', 'Pedido 401 · ejemplo');
  shipped.lines[0].packed = curve(1);
  const review = make('DEMO-624', 'X6312', 1, 'En revisión', 'Pedido para revisar · ejemplo');
  const returned = make('DEMO-625', 'X6311', 1, 'Devuelto', 'Pedido para corregir · ejemplo');
  returned.returnReason = 'El cliente pidió cambiar la cantidad de la talla 8. Corrige y vuelve a enviar.';
  const examples = [pending, partial, shipped, review, returned].filter(
    (o) => !state.orders.some((old) => old.id === o.id),
  );
  const stock = Object.fromEntries(Object.entries(state.stock).map(([ref, c]) => [ref, { ...c }]));
  // Delivered history predates the opening balance; only active examples affect the current shelf balance.
  for (const o of examples.filter((o) => ['En empaque', 'Incompleto'].includes(o.status)))
    for (const l of o.lines)
      for (const size of sizes) {
        const existingReserved = reserved(state, l.ref, size);
        stock[l.ref][size] = Math.max(stock[l.ref][size], existingReserved + l.quantities[size]) - l.packed[size];
      }
  return withDistributionExamples({
    ...state,
    stock,
    examplesVersion: 1,
    orders: [...examples, ...state.orders],
    history: [
      ...state.history,
      ...examples.map((o) => ({
        id: o.id,
        actor: 'demo',
        time: today() + 'T08:00:00-05:00',
        text:
          o.status === 'Despachado'
            ? 'Ejemplo histórico: 8 prendas despachadas en 1 paquete; ya excluidas del saldo inicial.'
            : `Ejemplo preparado para la reunión: ${o.id} · ${o.status}.`,
      })),
    ],
  });
}
export function referenceDistribution(state, ref) {
  const rows = state.orders
    .filter((o) => ['En empaque', 'Incompleto'].includes(o.status))
    .sort(queueOrder)
    .flatMap((order) =>
      order.lines
        .filter((l) => l.ref === ref && !(l.branch && order.shipments?.[l.branch]))
        .map((line) => ({ order, line })),
    );
  const requested = curve(0),
    packed = curve(0),
    remaining = curve(0);
  for (const { line } of rows)
    for (const size of sizes) {
      requested[size] += line.quantities[size] || 0;
      packed[size] += line.packed[size] || 0;
      remaining[size] += (line.quantities[size] || 0) - (line.packed[size] || 0);
    }
  return { rows, requested, packed, remaining, total: sum(requested), done: sum(packed), pending: sum(remaining) };
}
function withDistributionExamples(state) {
  if (state.distributionVersion === 1) return withProduction(state);
  const curves = [
    [0, 2, 3, 3, 4, 4, 2, 2],
    [0, 1, 2, 4, 4, 3, 3, 2],
    [0, 3, 4, 2, 2, 4, 4, 3],
    [0, 2, 2, 2, 3, 3, 4, 4],
  ];
  const stores = ['Local Centro · ejemplo', 'Local Norte · ejemplo', 'Local Sur · ejemplo', 'Local Plaza · ejemplo'];
  const orders = stores
    .map((client, i) => ({
      ...exampleDraft(),
      id: `DIST-${[454, 465, 651, 418][i]}`,
      invoice: String([454, 465, 651, 418][i]),
      client,
      seller: 'Adiela',
      example: true,
      source: 'Distribución de demostración · facturas y cantidades ilustrativas',
      city: ['Bogotá', 'Medellín', 'Cali', 'Montería'][i],
      destination: `${client} · dirección de muestra`,
      status: 'En empaque',
      instructions: 'Una bolsa rotulada por factura y referencia.',
      packages: 0,
      issue: '',
      lines: ['S6207', 'S6226', i % 2 ? 'X6312' : 'X6311'].map((ref, j) => ({
        ...newLine(ref),
        quantities: Object.fromEntries(sizes.map((size, k) => [size, curves[(i + j) % 4][k]])),
        notes: 'Surtido de ejemplo',
      })),
    }))
    .filter((o) => !state.orders.some((old) => old.id === o.id));
  const stock = Object.fromEntries(Object.entries(state.stock).map(([ref, c]) => [ref, { ...c }]));
  // Explicit demo entry matches the additional reservation; existing available balances remain unchanged.
  for (const o of orders) for (const l of o.lines) for (const size of sizes) stock[l.ref][size] += l.quantities[size];
  return withProduction({
    ...state,
    distributionVersion: 1,
    stock,
    orders: [...orders, ...state.orders],
    history: [
      ...state.history,
      ...orders.map((o) => ({
        id: o.id,
        actor: 'demo',
        time: today() + 'T08:00:00-05:00',
        text: `Entrada y reserva simuladas: ${orderUnits(o)} prendas para ${o.client}, orden ${o.invoice}.`,
      })),
    ],
  });
}
// shortcut: local profile guards demonstrate role separation; production requires server-side authentication and authorization.
export function normalizeOperations(saved) {
  if (!saved) return initialOperations();
  if (saved.version === 2) return withCatalogArticles(withRetail(withColors(withExamples(saved))));
  const base = baseOperations();
  return withCatalogArticles(
    withRetail(
      withColors(
        withExamples({
          ...base,
          ...saved,
          version: 2,
          stock: { ...base.stock, ...saved.stock },
          orders: saved.orders.map((o) => ({
            date: '2026-09-11',
            city: 'Por confirmar',
            address: '',
            administrator: '',
            taxId: '',
            phone: '',
            notes: '',
            destination: '',
            instructions: '',
            issue: '',
            packages: 0,
            ...o,
            status: o.status === 'Por autorizar' ? 'En revisión' : o.status,
            lines: [{ ...newLine(o.ref), price: o.price, quantities: o.quantities, packed: o.packed }],
          })),
        }),
      ),
    ),
  );
}
export function reserved(s, ref, size, color) {
  return s.orders
    .filter((o) => ['En empaque', 'Incompleto'].includes(o.status))
    .reduce(
      (n, o) =>
        n +
        o.lines
          .filter((l) => l.ref === ref && (color === undefined || colorKey(l.color) === colorKey(color)))
          .reduce((x, l) => x + (l.quantities[size] || 0) - (l.packed[size] || 0), 0),
      0,
    );
}
export function available(s, ref, size, color) {
  return (
    (color === undefined ? s.stock[ref]?.[size] || 0 : s.colorStock?.[ref]?.[colorKey(color)]?.[size] || 0) -
    reserved(s, ref, size, color)
  );
}
export function shortages(s, o) {
  return o.lines.flatMap((l) =>
    Object.entries(l.quantities)
      .filter(([size, n]) => n > available(s, l.ref, size, l.color))
      .map(([size, n]) => `${l.ref} · ${l.color} · talla ${size}: faltan ${n - available(s, l.ref, size, l.color)}`),
  );
}
export function canAuthorize(s, o) {
  return (
    o.status === 'En revisión' &&
    !!o.destination?.trim() &&
    !shortages(s, o).length &&
    [...new Set(o.lines.map((l) => l.ref))].every((ref) =>
      sizes.every(
        (size) =>
          o.lines.filter((l) => l.ref === ref).reduce((n, l) => n + l.quantities[size], 0) <= available(s, ref, size),
      ),
    )
  );
}
export function draftErrors(d) {
  const errors = [];
  if (!d.client?.trim()) errors.push('Escribe el cliente.');
  if (!d.city?.trim()) errors.push('Escribe la ciudad.');
  if (!d.address?.trim()) errors.push('Escribe la dirección de entrega.');
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(d.date || '') ||
    !Number.isFinite(Date.parse(d.date)) ||
    new Date(d.date).toISOString().slice(0, 10) !== d.date
  )
    errors.push('Selecciona una fecha válida.');
  if (d.deliveryDate && (!/^\d{4}-\d{2}-\d{2}$/.test(d.deliveryDate) || !Number.isFinite(Date.parse(d.deliveryDate))))
    errors.push('Revisa la fecha de entrega al cliente.');
  else if (d.deliveryDate && d.deliveryDate < d.date)
    errors.push('La fecha de entrega no puede ser anterior a la fecha del pedido.');
  if (d.urgent != null && typeof d.urgent !== 'boolean') errors.push('Revisa la marca de despacho inmediato.');
  const branches = d.branches || [];
  if (!Array.isArray(branches) || branches.length > 30) errors.push('Revisa las tiendas del pedido.');
  else if (branches.length) {
    if (branches.length < 2) errors.push('Un pedido para varias tiendas lleva al menos dos tiendas.');
    if (
      branches.some(
        (b) =>
          typeof b?.id !== 'string' ||
          typeof b.name !== 'string' ||
          !b.name.trim() ||
          b.name.length > 200 ||
          (b.address || '').length > 200 ||
          (b.city || '').length > 200,
      )
    )
      errors.push('Escribe el nombre de cada tienda.');
    if (new Set(branches.map((b) => (b.name || '').trim().toLowerCase())).size !== branches.length)
      errors.push('Cada tienda debe tener un nombre distinto.');
    if (branches.length > 1 && d.lines?.some((l) => !branches.some((b) => b.id === l.branch)))
      errors.push('Indica a qué tienda va cada línea.');
  }
  if (!d.lines?.length) errors.push('Agrega al menos una referencia.');
  if (
    new Set(d.lines?.map((l) => `${l.ref}:${colorKey(l.color)}:${branches.length > 1 ? l.branch : ''}`)).size !==
    d.lines?.length
  )
    errors.push('Combina las cantidades de la misma referencia y color en una sola línea por tienda.');
  for (const l of d.lines || [])
    if (
      typeof l.color !== 'string' ||
      !l.color.trim() ||
      l.color.length > 200 ||
      !catalog.some((p) => p.ref === l.ref) ||
      !Number.isSafeInteger(l.price) ||
      l.price < 1 ||
      l.price > 10000000 ||
      Object.keys(l.quantities).length !== sizes.length ||
      sizes.some(
        (size) => !Number.isSafeInteger(l.quantities[size]) || l.quantities[size] < 0 || l.quantities[size] > 1000,
      ) ||
      sum(l.quantities) < 1
    )
      errors.push(`Revisa precio y cantidades de ${l.ref}.`);
  // Entregas parciales (nota del tablero, 28 nov): cada referencia puede llevar la fecha que programó el cliente.
  for (const l of d.lines || [])
    if (l.scheduled && (!/^\d{4}-\d{2}-\d{2}$/.test(l.scheduled) || !Number.isFinite(Date.parse(l.scheduled))))
      errors.push(`Revisa la fecha programada de ${l.ref}.`);
    else if (l.scheduled && l.scheduled < d.date)
      errors.push(`La fecha programada de ${l.ref} no puede ser anterior al pedido.`);
    else if (l.scheduled && d.deliveryDate && l.scheduled > d.deliveryDate)
      errors.push(`La fecha programada de ${l.ref} pasa la fecha de entrega final.`);
  return errors;
}
export function operationsReducer(state, action) {
  if (
    action.kind === 'AUTH_KEY' &&
    action.role === 'direction' &&
    userById(action.user)?.caps?.includes('authorize') &&
    authorized(state, action.current) &&
    /^\d{4,8}$/.test(action.next || '')
  )
    return {
      ...state,
      authKey: action.next,
      history: [
        ...state.history,
        {
          id: 'llave',
          actor: 'direction',
          time: new Date().toISOString(),
          text: 'Martha cambió la llave de autorización.',
        },
      ],
    };
  if (action.kind?.startsWith('PROD_')) return productionReducer(state, action);
  if (action.kind?.startsWith('RETAIL_')) return retailReducer(state, action);
  if (!permissions[action.role]?.includes(action.kind)) return state;
  const order = state.orders.find((o) => o.id === action.id);
  const commit = (patch, text, id = action.id) => ({
    ...state,
    ...patch,
    history: [...state.history, { text, id, actor: action.role, time: new Date().toISOString() }],
  });
  const replace = (next) => state.orders.map((o) => (o.id === next.id ? next : o));
  if (action.kind === 'PRICE_OVERRIDE' && state.draft) {
    const line = state.draft.lines.find((l) => lineKey(l) === action.line);
    if (!line || !authorized(state, action.authKey)) return state;
    if (action.price == null) {
      const { override, ...rest } = line;
      return {
        ...state,
        draft: repriceDraft(state, { ...state.draft, lines: state.draft.lines.map((l) => (l === line ? rest : l)) }),
      };
    }
    if (!Number.isSafeInteger(action.price) || action.price < 1 || action.price > 10000000) return state;
    return commit(
      {
        draft: repriceDraft(state, {
          ...state.draft,
          lines: state.draft.lines.map((l) =>
            l === line ? { ...l, override: { price: action.price, by: 'Martha', at: new Date().toISOString() } } : l,
          ),
        }),
      },
      `Precio de ${line.ref} cambiado a ${action.price} COP con la llave de Martha.`,
      'borrador',
    );
  }
  if (action.kind === 'DRAFT' && action.draft && Array.isArray(action.draft.lines))
    return {
      ...state,
      draft: repriceDraft(state, {
        ...action.draft,
        // El precio cambiado con llave solo lo pone PRICE_OVERRIDE: un borrador no puede traerlo por su cuenta.
        lines: identifyLines(action.draft.lines).map((l) => {
          const { override, ...rest } = l,
            prev = state.draft?.lines?.find((x) => lineKey(x) === lineKey(l));
          return prev?.override ? { ...rest, override: prev.override } : rest;
        }),
      }),
    };
  if (action.kind === 'EDIT_RETURNED' && order?.seller === 'Adiela' && order.status === 'Devuelto')
    return { ...state, draft: { ...order, editId: order.id } };
  if (action.kind === 'SUBMIT' && !draftErrors(state.draft).length) {
    const d = repriceDraft(state, state.draft),
      original = d.editId ? state.orders.find((o) => o.id === d.editId) : null;
    if (d.editId && (original?.status !== 'Devuelto' || original.seller !== 'Adiela')) return state;
    let next = 625;
    while (state.orders.some((o) => o.id === String(next).padStart(4, '0'))) next++;
    const id = original?.id || String(next).padStart(4, '0');
    const multi = (d.branches || []).length > 1;
    const result = {
      ...d,
      id,
      seller: 'Adiela',
      source: d.source || 'Venta en visita · Adiela',
      status: 'En revisión',
      urgent: !!d.urgent,
      deliveryDate: d.deliveryDate || '',
      branches: multi
        ? d.branches.map((b) => ({
            id: b.id,
            name: b.name.trim(),
            city: (b.city || '').trim(),
            address: (b.address || '').trim(),
          }))
        : [],
      destination: d.address || (multi ? 'Varias tiendas' : ''),
      instructions: '',
      issue: '',
      packages: 0,
      pickedBy: '',
      shipments: {},
      log: original?.log || [],
      lines: d.lines.map((l) => ({ ...l, ...(multi ? {} : { branch: undefined }), packed: curve(0) })),
    };
    delete result.editId;
    return commit(
      { orders: original ? replaceById(state.orders, result) : [result, ...state.orders], draft: blankDraft() },
      `Adiela envió el pedido ${id} a revisión de Ventas.`,
      id,
    );
  }
  if (
    action.kind === 'ASSIGN' &&
    order &&
    ['En revisión', 'En empaque', 'Incompleto'].includes(order.status) &&
    action.field === 'destination' &&
    typeof action.value === 'string' &&
    action.value.length <= 1000
  )
    return { ...state, orders: replace({ ...order, [action.field]: action.value }) };
  if (
    action.kind === 'CLASSIFY_COLOR' &&
    catalog.some((p) => p.ref === action.ref) &&
    typeof action.color === 'string' &&
    action.color.trim() &&
    action.color.length <= 200 &&
    colorKey(action.color) !== 'por confirmar' &&
    sizes.includes(action.size) &&
    Number.isSafeInteger(action.quantity) &&
    action.quantity > 0 &&
    action.quantity <= available(state, action.ref, action.size, 'Por confirmar')
  ) {
    const colorStock = colorDelta(
      colorDelta(state.colorStock, action.ref, 'Por confirmar', action.size, -action.quantity),
      action.ref,
      action.color,
      action.size,
      action.quantity,
    );
    return commit(
      { colorStock },
      `Bodega identificó ${action.quantity} prendas: ${action.ref}, ${action.color}, talla ${action.size}. Total de inventario sin cambios.`,
      action.ref,
    );
  }
  if (
    action.kind === 'LOCATION' &&
    catalog.some((p) => p.ref === action.ref) &&
    typeof action.value === 'string' &&
    action.value.trim() &&
    action.value.length <= 100
  )
    return { ...state, locations: { ...state.locations, [action.ref]: action.value.trim() } };
  // Detalles que surgen en el proceso: Ventas y Bodega los escriben en la misma orden y ambos los ven.
  if (
    action.kind === 'NOTE' &&
    order &&
    typeof action.text === 'string' &&
    action.text.trim() &&
    action.text.length <= 500
  ) {
    const by = userById(action.user)?.name || roles[action.role].label;
    return commit(
      {
        orders: replace({
          ...order,
          log: [
            ...(order.log || []),
            { at: new Date().toISOString(), role: action.role, by, text: action.text.trim() },
          ],
        }),
      },
      `${by} anotó en ${order.id}: ${action.text.trim()}`,
    );
  }
  if (
    action.kind === 'CLIENT_FORMAT' &&
    typeof action.client === 'string' &&
    action.client.trim() &&
    action.client.length <= 200 &&
    typeof action.format?.kind === 'string' &&
    Array.isArray(action.format.stores) &&
    action.format.stores.length <= 40 &&
    action.format.stores.every(
      (x) =>
        typeof x?.name === 'string' &&
        x.name.length <= 200 &&
        ['label', 'city', 'address'].every((k) => x[k] == null || (typeof x[k] === 'string' && x[k].length <= 200)),
    )
  )
    return {
      ...state,
      clientFormats: {
        ...state.clientFormats,
        [formatKey(action.client)]: {
          client: action.client.trim(),
          kind: action.format.kind.slice(0, 100),
          stores: action.format.stores.map((x) => ({
            name: x.name,
            label: x.label || '',
            city: x.city || '',
            address: x.address || '',
          })),
          savedAt: new Date().toISOString(),
        },
      },
    };
  if (
    action.kind === 'PAYMENT' &&
    order &&
    order.status !== 'Devuelto' &&
    (action.role === 'sales' || userById(action.user)?.caps?.includes('payments')) &&
    Number.isSafeInteger(action.amount) &&
    action.amount > 0 &&
    action.amount <= paymentState(order).due &&
    (action.method == null || (typeof action.method === 'string' && action.method.length <= 60)) &&
    (action.note == null || (typeof action.note === 'string' && action.note.length <= 200))
  ) {
    const by = userById(action.user)?.name || (action.role === 'sales' ? 'Adiela' : 'Administración'),
      payment = {
        id: `${order.id}-pago-${(order.payments || []).length + 1}`,
        amount: action.amount,
        method: (action.method || '').trim(),
        note: (action.note || '').trim(),
        at: new Date().toISOString(),
        by,
      },
      next = { ...order, payments: [...(order.payments || []), payment] };
    return commit(
      { orders: replace(next) },
      `Pago de ${order.client} en el pedido ${order.id}: ${action.amount} COP${payment.method ? ` (${payment.method})` : ''}. ${paymentState(next).label}. Registró ${by}.`,
    );
  }
  // Anular un pago registrado es un cambio a algo cerrado: necesita la llave de Martha y deja el motivo.
  if (
    action.kind === 'PAYMENT_VOID' &&
    order &&
    authorized(state, action.authKey) &&
    typeof action.reason === 'string' &&
    action.reason.trim() &&
    action.reason.length <= 200
  ) {
    const pay = (order.payments || []).find((x) => x.id === action.paymentId && !x.voided);
    if (!pay) return state;
    const next = {
      ...order,
      payments: order.payments.map((x) =>
        x.id === pay.id ? { ...x, voided: { at: new Date().toISOString(), reason: action.reason.trim() } } : x,
      ),
    };
    return commit(
      { orders: replace(next) },
      `Pago de ${pay.amount} COP del pedido ${order.id} anulado con la llave de Martha: ${action.reason.trim()}.`,
    );
  }
  // Pestaña de Diseño (nota del tablero, 28 nov): Diseño y Ventas se avisan qué cambia en el catálogo.
  const designNotes = Array.isArray(state.designNotes) ? state.designNotes : [];
  const who = action.role === 'design' ? 'Diseño' : userById(action.user)?.name || 'Ventas';
  const short = (v, n = 600) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
  if (
    action.kind === 'DESIGN_NOTE' &&
    designKinds.includes(action.noteType) &&
    short(action.text) &&
    (action.ref == null || (typeof action.ref === 'string' && action.ref.length <= 40))
  ) {
    const note = {
      id: `DIS-${designNotes.length + 1}`,
      type: action.noteType,
      ref: (action.ref || '').trim().toUpperCase(),
      text: action.text.trim(),
      status: 'Pendiente',
      by: who,
      at: new Date().toISOString(),
      replies: [],
    };
    return commit(
      { designNotes: [note, ...designNotes] },
      `${who} avisó: ${note.type}${note.ref ? ` · ${note.ref}` : ''}.`,
      note.id,
    );
  }
  const dnote = designNotes.find((x) => x.id === action.noteId);
  if (action.kind === 'DESIGN_REPLY' && dnote && short(action.text))
    return commit(
      {
        designNotes: designNotes.map((x) =>
          x.id === dnote.id
            ? { ...x, replies: [...x.replies, { by: who, text: action.text.trim(), at: new Date().toISOString() }] }
            : x,
        ),
      },
      `${who} respondió en ${dnote.id}.`,
      dnote.id,
    );
  if (
    action.kind === 'DESIGN_STATUS' &&
    dnote &&
    designStatuses.includes(action.status) &&
    dnote.status !== action.status
  )
    return commit(
      { designNotes: designNotes.map((x) => (x.id === dnote.id ? { ...x, status: action.status, statusBy: who } : x)) },
      `${dnote.id}: ${action.status} · ${who}.`,
      dnote.id,
    );
  if (
    action.kind === 'URGENT' &&
    order &&
    ['En revisión', 'En empaque', 'Incompleto'].includes(order.status) &&
    typeof action.value === 'boolean'
  )
    return commit(
      { orders: replace({ ...order, urgent: action.value }) },
      action.value
        ? `Ventas marcó ${order.id} como despacho inmediato.`
        : `Ventas quitó el despacho inmediato de ${order.id}.`,
    );
  if (
    action.kind === 'PICKER' &&
    order &&
    ['En empaque', 'Incompleto'].includes(order.status) &&
    warehousePeople.includes(action.value)
  )
    return commit(
      { orders: replace({ ...order, pickedBy: action.value }) },
      `${action.value} saca las referencias de ${order.id}.`,
    );
  if (
    action.kind === 'PACK_NOTE' &&
    ['En empaque', 'Incompleto'].includes(order?.status) &&
    typeof action.value === 'string' &&
    action.value.length <= 1000
  )
    return { ...state, orders: replace({ ...order, instructions: action.value }) };
  if (action.kind === 'AUTHORIZE' && order && canAuthorize(state, order))
    return commit(
      { orders: replace({ ...order, status: 'En empaque' }) },
      `Ventas envió ${order.id} a Bodega y reservó ${orderUnits(order)} prendas.`,
    );
  if (action.kind === 'RETURN' && order?.status === 'En revisión' && action.reason?.trim())
    return commit(
      { orders: replace({ ...order, status: 'Devuelto', returnReason: action.reason.trim() }) },
      `Ventas devolvió ${order.id}: ${action.reason.trim()}`,
    );
  const matches = order?.lines.filter((l) => (action.lineId ? lineKey(l) === action.lineId : l.ref === action.ref));
  const line = matches?.length === 1 ? matches[0] : null;
  if (
    action.kind === 'PACK' &&
    ['En empaque', 'Incompleto'].includes(order?.status) &&
    line &&
    !(line.branch && order.shipments?.[line.branch]) &&
    sizes.includes(action.size) &&
    Number.isSafeInteger(action.quantity) &&
    action.quantity >= 0 &&
    action.quantity <= line.quantities[action.size]
  ) {
    const delta = action.quantity - line.packed[action.size];
    if (!delta || delta > (state.colorStock?.[line.ref]?.[colorKey(line.color)]?.[action.size] || 0)) return state;
    const lines = order.lines.map((l) =>
      lineKey(l) === lineKey(line) ? { ...l, packed: { ...l.packed, [action.size]: action.quantity } } : l,
    );
    return commit(
      {
        colorStock: colorDelta(state.colorStock, line.ref, line.color, action.size, -delta),
        stock: {
          ...state.stock,
          [line.ref]: { ...state.stock[line.ref], [action.size]: state.stock[line.ref][action.size] - delta },
        },
        orders: replace({ ...order, lines }),
      },
      `Bodega ${delta > 0 ? 'empacó' : 'devolvió a estantería'} ${Math.abs(delta)} · ${line.ref} · ${line.color} · talla ${action.size}.`,
    );
  }
  if (
    action.kind === 'ISSUE' &&
    ['En empaque', 'Incompleto'].includes(order?.status) &&
    typeof action.message === 'string'
  )
    return commit(
      {
        orders: replace({
          ...order,
          issue: action.message.trim(),
          status: action.message.trim() ? 'Incompleto' : 'En empaque',
        }),
      },
      action.message.trim()
        ? `Bodega reportó: ${action.message.trim()}`
        : 'Bodega confirmó que la novedad está resuelta.',
    );
  // Despacho en lonas: cada lona sale de insumos. Con varias tiendas, cada tienda sale por separado y la orden se cierra con la última.
  if (
    action.kind === 'SHIP' &&
    action.verified === true &&
    ['En empaque', 'Incompleto'].includes(order?.status) &&
    !order.issue &&
    warehousePeople.includes(order.pickedBy) &&
    Number.isSafeInteger(action.packages) &&
    action.packages > 0 &&
    action.packages <= 999
  ) {
    const branches = branchesOf(order);
    if (branches.length) {
      const b = branches.find((x) => x.id === action.branch),
        lines = order.lines.filter((l) => l.branch === action.branch);
      if (!b || order.shipments?.[b.id] || !lines.length || lines.some((l) => sum(l.packed) !== sum(l.quantities)))
        return state;
      const shipments = {
          ...order.shipments,
          [b.id]: { lonas: action.packages, at: new Date().toISOString(), by: order.pickedBy },
        },
        all = branches.every((x) => shipments[x.id]);
      const units = lines.reduce((n, l) => n + sum(l.quantities), 0),
        packages = Object.values(shipments).reduce((n, x) => n + x.lonas, 0);
      return commit(
        {
          production: lonaOut(state.production, action.packages, `Pedido ${order.id} · ${b.name}`, order.pickedBy),
          orders: replace({ ...order, shipments, packages, status: all ? 'Despachado' : order.status }),
        },
        `Bodega despachó ${b.name} del pedido ${order.id}: ${action.packages} ${action.packages === 1 ? 'lona' : 'lonas'}, ${units} prendas.${all ? ' Pedido completo.' : ''}`,
      );
    }
    // Entrega parcial por referencias: salen las líneas elegidas, completas; la orden se cierra con la última entrega.
    const shippedKeys = new Set(Object.values(order.shipments || {}).flatMap((x) => x.lines || []));
    const lonasSoFar = Object.values(order.shipments || {}).reduce((n, x) => n + (x.lonas || 0), 0);
    if (Array.isArray(action.lines) && action.lines.length) {
      const keys = [...new Set(action.lines)],
        chosen = order.lines.filter((l) => keys.includes(lineKey(l)));
      if (
        chosen.length !== keys.length ||
        chosen.some((l) => shippedKeys.has(lineKey(l)) || sum(l.packed) !== sum(l.quantities))
      )
        return state;
      const rest = order.lines.filter((l) => !shippedKeys.has(lineKey(l)) && !keys.includes(lineKey(l))),
        n = Object.keys(order.shipments || {}).filter((k) => k.startsWith('parcial-')).length + 1,
        units = chosen.reduce((t, l) => t + sum(l.quantities), 0);
      return commit(
        {
          production: lonaOut(
            state.production,
            action.packages,
            `Pedido ${order.id} · entrega parcial ${n}`,
            order.pickedBy,
          ),
          orders: replace({
            ...order,
            status: rest.length ? order.status : 'Despachado',
            packages: lonasSoFar + action.packages,
            shipments: {
              ...order.shipments,
              [`parcial-${n}`]: {
                lonas: action.packages,
                at: new Date().toISOString(),
                by: order.pickedBy,
                lines: keys,
              },
            },
          }),
        },
        `Bodega despachó la entrega parcial ${n} del pedido ${order.id}: ${chosen.map((l) => l.ref).join(', ')} · ${units} prendas en ${action.packages} ${action.packages === 1 ? 'lona' : 'lonas'}.${rest.length ? '' : ' Pedido completo.'}`,
      );
    }
    if (orderUnits(order) !== packedUnits(order)) return state;
    const remaining = order.lines.filter((l) => !shippedKeys.has(lineKey(l)));
    if (!remaining.length) return state;
    const partial = shippedKeys.size > 0;
    return commit(
      {
        production: lonaOut(state.production, action.packages, `Pedido ${order.id} · ${order.client}`, order.pickedBy),
        orders: replace({
          ...order,
          status: 'Despachado',
          packages: lonasSoFar + action.packages,
          shipments: partial
            ? {
                ...order.shipments,
                final: {
                  lonas: action.packages,
                  at: new Date().toISOString(),
                  by: order.pickedBy,
                  lines: remaining.map(lineKey),
                },
              }
            : { all: { lonas: action.packages, at: new Date().toISOString(), by: order.pickedBy } },
        }),
      },
      `Bodega cerró ${order.id}: ${action.packages} ${action.packages === 1 ? 'lona' : 'lonas'}, ${remaining.reduce((t, l) => t + sum(l.quantities), 0)} prendas${partial ? ' de la última entrega' : ''}. Sin un segundo descuento.`,
    );
  }
  return state;
}
function replaceById(orders, next) {
  return orders.map((o) => (o.id === next.id ? next : o));
}

function withProduction(state) {
  if (state.production?.version === 2) return state;
  // Versión 1: demo anterior. Conserva sus cortes y agrega rutas, estaciones y los datos reales de 2026.
  if (state.production?.version === 1) return { ...state, production: upgradeProduction(state.production) };
  const production = initialProduction(),
    w = state.workshop;
  if (w) {
    const quantities = { ...curve(), ...w.planned },
      receipt = w.received
        ? {
            good: { ...curve(), ...w.received },
            repair: curve(),
            promotion: curve(),
            corrected: curve(),
            receivedAt: '2026-09-12T08:00:00-05:00',
          }
        : null;
    const bill = w.bill
      ? {
          ...w.bill,
          assignment: '592-A1',
          lines: [
            { ref: w.ref, color: 'Por confirmar', quantity: sum(w.received), rate: w.bill.rate, total: w.bill.total },
          ],
        }
      : null;
    production.cuts.push({
      id: '592',
      origin: 'CK',
      base: 'Falda pliegues',
      quantities,
      stage: 'Cortado',
      assignments: [
        {
          id: '592-A1',
          providerId: 'sat-1',
          quantities,
          stage: 'Terminado',
          outputs: [
            {
              id: '592-A1-1',
              ref: w.ref,
              color: 'Por confirmar',
              finish: 'Bordado',
              rate: w.bill?.rate || 3500,
              quantities,
              receipt,
            },
          ],
          bill,
        },
      ],
      history: ['Corte conservado del ejemplo anterior. La migración no vuelve a sumar inventario.'],
    });
  }
  return {
    ...state,
    production,
    stock: { J2530: curve(), J20901: curve(), ...state.stock },
    orders: state.orders.map((o) => ({
      ...o,
      lines: o.lines.map((l) => ({ ...l, color: l.color || 'Por confirmar' })),
    })),
    draft: { ...state.draft, lines: state.draft.lines.map((l) => ({ ...l, color: l.color || 'Por confirmar' })) },
  };
}

function withColors(state) {
  if (state.colorVersion === 1) return state;
  const colorStock = Object.fromEntries(
    Object.entries(state.stock).map(([ref, q]) => [ref, { 'por confirmar': { ...q } }]),
  );
  // Reserve the known colors of existing open orders; unclassified balances remain explicit.
  for (const o of state.orders.filter((o) => ['En empaque', 'Incompleto'].includes(o.status)))
    for (const l of o.lines) {
      const key = colorKey(l.color);
      if (key === 'por confirmar') continue;
      for (const size of sizes) {
        const n = Math.min(
          Math.max(0, l.quantities[size] - l.packed[size]),
          colorStock[l.ref]?.['por confirmar']?.[size] || 0,
        );
        colorStock[l.ref][key] ??= curve();
        colorStock[l.ref][key][size] += n;
        colorStock[l.ref]['por confirmar'][size] -= n;
      }
    }
  return {
    ...state,
    colorVersion: 1,
    colorStock,
    orders: state.orders.map((o) => ({ ...o, lines: identifyLines(o.lines) })),
    draft: { ...state.draft, lines: identifyLines(state.draft.lines) },
  };
}

export function practiceOperations() {
  let s = initialOperations();
  for (const size of sizes)
    for (const color of ['Azul', 'Rosa'])
      s = operationsReducer(s, { role: 'warehouse', kind: 'CLASSIFY_COLOR', ref: 'X6311', size, color, quantity: 5 });
  const draft = {
    ...exampleDraft(),
    client: 'Local Arcoíris · práctica',
    lines: [
      { ...newLine('X6311', 2), color: 'Azul' },
      { ...newLine('X6311', 1), color: 'Rosa' },
    ],
  };
  return { ...s, draft: { ...draft, lines: identifyLines(draft.lines) } };
}

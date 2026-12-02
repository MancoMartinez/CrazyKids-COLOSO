import { addColorQuantities } from './colorInventory.js';
import real from './data/real2026.js';

// Tallas de producción: las 18 columnas de CORTES 2026. Ventas conserva sus 8 tallas.
export const allSizes = real.sizes;
const legacySizes = ['2', '4', '6', '8', '10', '12', '14', '16'];
const curve = (n = 0) => Object.fromEntries(legacySizes.map((s) => [s, n]));
export const pcurve = (n = 0) => Object.fromEntries(allSizes.map((s) => [s, n]));
const q = (o, s) => o?.[s] || 0;
const total = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const valid = (o) =>
  !!o &&
  typeof o === 'object' &&
  Object.keys(o).every((k) => allSizes.includes(k)) &&
  Object.values(o).every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 100000);
const text = (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 200;
const optText = (v) => v == null || (typeof v === 'string' && v.length <= 200);
const count = (v, max = 100000) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const now = () => new Date().toISOString();

export const productionStages = [
  'Trazo',
  'Corte',
  'Cortado',
  'Satélite',
  'Tintorería',
  'Fábrica',
  'Terminación',
  'Terminado',
];
export const productionRefs = ['J2530', 'J20901', 'S6226', 'F6161'];
// Estaciones previas al satélite, en el orden confirmado el 10 de noviembre.
export const preStations = [
  ['laser', 'Corte láser'],
  ['bordado', 'Bordado'],
  ['estampado', 'Estampado'],
];
// Pasos internos de estampado, en orden.
export const printSteps = [
  ['revelado', 'Revelado'],
  ['estampado', 'Estampado'],
  ['lavado', 'Lavado'],
];
// Labores de terminación (7): sin orden fijo. Martha confirmó el 10 de noviembre que el termofijado se hace en terminación,
// al principio o al final según la carga de trabajo. Aplica solo a los cortes que lo llevan.
export const finishingTasks = [
  ['tache', 'Tache'],
  ['presilla', 'Presilla'],
  ['termo', 'Termofijado'],
  ['boton', 'Botón interno'],
  ['tiquete', 'Tiquete'],
  ['embolsado', 'Embolsado'],
  ['conteo', 'Conteo'],
];
export const stationLabel = Object.fromEntries([
  ...preStations,
  ...finishingTasks,
  ['satelite', 'Satélite'],
  ['tintoreria', 'Tintorería'],
]);
export const boardStations = [
  ['corte', 'Trazo y corte'],
  ['laser', 'Corte láser'],
  ['bordado', 'Bordado'],
  ['estampado', 'Estampado'],
  ['asignar', 'Por asignar a satélite'],
  ['satelite', 'Satélite o maquila'],
  ['tintoreria', 'Tintorería'],
  ['terminacion', 'Terminación'],
  ['recibir', 'Por recibir en Bodega'],
  ['bodega', 'En bodega'],
];
const routeKeys = ['laser', 'bordado', 'estampado', 'tintoreria', 'termo'];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const cleanRoute = (r) =>
  r && typeof r === 'object'
    ? Object.fromEntries(routeKeys.map((k) => [k, k === 'tintoreria' && r[k] == null ? null : !!r[k]]))
    : null;
const blankStation = () => ({ status: 'Pendiente', owner: '', logs: [] });
export const routeText = (r) =>
  [
    ...preStations.filter(([k]) => r[k]).map(([, l]) => l),
    'Satélite',
    r.tintoreria == null ? 'Tintorería por definir' : r.tintoreria ? 'Tintorería' : null,
    r.termo ? 'Terminación con termofijado' : 'Terminación',
    'Bodega',
  ]
    .filter(Boolean)
    .join(' → ');
export const tasksFor = (c) => finishingTasks.filter(([k]) => k !== 'termo' || c.route?.termo);
export const preOrder = (c) => preStations.filter(([k]) => c.route?.[k]).map(([k]) => k);
export const currentPre = (c) =>
  c.stage === 'Cortado' ? preOrder(c).find((k) => c.pre?.[k]?.status !== 'Entregado') : undefined;
export const preDone = (c) => !c.route || preOrder(c).every((k) => c.pre?.[k]?.status === 'Entregado');
export const finishingDone = (c, a) =>
  !!a.finishing?.floorAt && tasksFor(c).every(([k]) => a.finishing.tasks[k]?.status === 'Hecho');
export const unassigned = (c) => total(c.quantities) - c.assignments.reduce((n, a) => n + total(a.quantities), 0);
export const cutNumber = (c) => c.number || c.id;
// Cortes ilustrativos del recorrido de práctica.
export const exampleCuts = ['28', '29', 'M-30', '31', '592'];
export const isExample = (c) => exampleCuts.includes(c.id);
export const cutTitle = (c) => `Corte ${cutNumber(c)}${isExample(c) ? ' · ejemplo' : ''}`;

// --- Datos reales 2026 ------------------------------------------------------
const slug = (v) =>
  v
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const realId = (n) => `26-${n}`;
const sheetStage = {
  'EN CONFECCION': 'Satélite',
  'REMATE SATELITE': 'Satélite',
  'EN TINTORERIA': 'Tintorería',
  'EN TERMINADO': 'Fábrica',
  'EN BODEGA': 'En bodega',
};
export function realProviders() {
  return real.satellites.map((name) => ({
    id: `sat-${slug(name)}`,
    name,
    type: 'Satélite',
    document: '',
    phone: '',
    address: '',
    rates: {},
    priceList: real.rates.filter((r) => r[0] === name).map((r) => [r[1], r[2]]),
    source: 'excel',
  }));
}
export function realCuts() {
  return real.cuts.map((r) => {
    const companion = r.kind === 'Forro',
      hasSat = !!r.sat && !companion,
      closed = !hasSat && !companion && r.estado === 'EN BODEGA';
    const stage = hasSat ? sheetStage[r.estado] || 'Satélite' : null;
    const route = companion
      ? null
      : {
          laser: !!r.laser,
          bordado: !!r.bordado,
          estampado: !!r.estampado,
          tintoreria: r.tint ? r.tint !== 'NO LLEVA' : ['Tintorería'].includes(stage) ? true : null,
          termo: false,
        };
    const pre = route
      ? Object.fromEntries(
          preStations
            .filter(([k]) => route[k])
            .map(([k]) => [
              k,
              hasSat || closed ? { status: 'Entregado', owner: '', logs: [], imported: true } : blankStation(),
            ]),
        )
      : undefined;
    const track = Object.fromEntries(
      [
        'sent',
        'remOut',
        'back',
        'remIn',
        'short',
        'cash',
        'tint',
        'tQtyIn',
        'tRemIn',
        'tQtyOut',
        'tRemOut',
        'tShort',
        'obs',
      ]
        .filter((k) => r[k] !== undefined)
        .map((k) => [k, r[k]]),
    );
    const id = realId(r.n);
    return clean({
      id,
      number: r.n,
      source: 'excel',
      kind: r.kind,
      companion,
      parent: r.parent ? realId(r.parent) : undefined,
      origin: 'CK',
      name: r.name,
      base: r.base || '',
      code: r.code || '',
      date: r.d || '',
      quantities: { ...r.q },
      sheetTotal: r.total || 0,
      fabric: r.fabric || '',
      used: r.used || 0,
      unit: r.unit || '',
      avg: r.avg || 0,
      layers: r.layers || '',
      cutter: r.cutter || '',
      sheet: clean({ estado: r.estado || '', sat: r.sat || '', track: companion ? track : undefined }),
      closed: closed ? 'En bodega' : undefined,
      stage: 'Cortado',
      route,
      pre,
      assignments: hasSat
        ? [
            {
              id: `${id}-A1`,
              providerId: `sat-${slug(r.sat)}`,
              quantities: { ...r.q },
              stage,
              outputs: [],
              bill: null,
              imported: true,
              track,
              dates: {},
            },
          ]
        : [],
      history: ['Cargado desde SEGUIMIENTO 2026, tal como está en el Excel.'],
    });
  });
}
export const realData = real;
export const upgradeProduction = (p) => ({
  ...p,
  version: 2,
  providers: [...p.providers, ...realProviders().filter((v) => !p.providers.some((x) => x.id === v.id))],
  cuts: [...p.cuts, ...realCuts().filter((c) => !p.cuts.some((x) => x.id === c.id))],
  owners: p.owners || {},
  supplyOuts: p.supplyOuts || [],
});

export function initialProduction() {
  return upgradeProduction({
    version: 1,
    providers: [
      {
        id: 'sat-1',
        name: 'Gonzalo Rodríguez',
        type: 'Satélite',
        document: '',
        phone: '',
        address: '',
        rates: { J2530: 3500, J20901: 4200, S6226: 3200, F6161: 3500 },
      },
      {
        id: 'sat-2',
        name: 'Taller Norte · ejemplo',
        type: 'Satélite',
        document: '',
        phone: '',
        address: '',
        rates: { J2530: 3800, J20901: 4500, S6226: 3400, F6161: 3700 },
      },
      {
        id: 'maq-1',
        name: 'Rodolfo Granados',
        type: 'Maquila externa',
        document: '',
        phone: '',
        address: '',
        rates: { J2530: 7000, J20901: 8000, S6226: 6500, F6161: 6000 },
      },
    ],
    cuts: [
      {
        id: '28',
        origin: 'CK',
        base: 'Base infantil · ejemplo',
        quantities: { ...curve(), 4: 50, 6: 50, 8: 50 },
        stage: 'Cortado',
        assignments: [
          {
            id: '28-A1',
            providerId: 'sat-1',
            quantities: { ...curve(), 4: 50, 6: 50, 8: 50 },
            stage: 'Terminación',
            outputs: [],
            bill: null,
          },
        ],
        history: ['Corte de muestra: 150 prendas, todavía sin referencia final.'],
      },
      {
        id: '29',
        origin: 'CK',
        base: 'Short base · ejemplo',
        quantities: { ...curve(), 6: 40, 8: 40, 10: 40 },
        stage: 'Trazo',
        assignments: [],
        history: ['Corte CK preparado para recorrer desde Trazo.'],
      },
      {
        id: 'M-30',
        origin: 'Maquila externa',
        base: 'Confección externa · ejemplo',
        quantities: { ...curve(), 8: 20, 10: 20 },
        stage: 'Cortado',
        assignments: [
          {
            id: 'M-30-A1',
            providerId: 'maq-1',
            quantities: { ...curve(), 8: 20, 10: 20 },
            stage: 'Satélite',
            outputs: [],
            bill: null,
          },
        ],
        history: ['Trabajo contratado a Rodolfo Granados. No pasó por corte interno CK.'],
      },
      {
        id: '31',
        origin: 'CK',
        base: 'Falda base · ejemplo',
        quantities: { ...curve(), 6: 10, 8: 10 },
        stage: 'Cortado',
        assignments: [
          {
            id: '31-A1',
            providerId: 'sat-2',
            quantities: { ...curve(), 6: 10, 8: 10 },
            stage: 'Terminado',
            outputs: [
              {
                id: '31-A1-1',
                ref: 'F6161',
                color: 'Azul',
                finish: 'Bordado',
                rate: 3700,
                quantities: { ...curve(), 6: 10, 8: 10 },
                receipt: null,
              },
            ],
            bill: null,
          },
        ],
        history: ['Ejemplo listo para recepción y clasificación en Bodega.'],
      },
    ],
  });
}
export const assignmentTotal = (a) => total(a.quantities);
export const outputPending = (o) =>
  o.receipt ? total(o.receipt.repair) + total(o.receipt.promotion) : total(o.quantities);
// Martha, 10 de noviembre: la confección se paga normal al satélite. Si una prenda sale dañada por el satélite se negocia
// y queda en observaciones de pago. Por eso promoción no bloquea la cuenta; las prendas en corrección sí.
export const payable = (a) =>
  a.stage === 'Terminado' && a.outputs.length > 0 && a.outputs.every((o) => o.receipt && total(o.receipt.repair) === 0);
export const assignmentAmount = (a) => a.outputs.reduce((n, o) => n + total(o.quantities) * o.rate, 0);

// Insumos: el saldo parte de la cantidad del Excel y descuenta las salidas registradas aquí.
export function supplyAvailable(p, category, item, size) {
  const base = size ? item.sizes?.[size] : item.c;
  if (!Number.isFinite(base)) return null;
  return (
    base -
    (p.supplyOuts || [])
      .filter((o) => o.category === category && o.ref === item.r && (o.size || '') === (size || ''))
      .reduce((n, o) => n + o.qty, 0)
  );
}

export function productionReducer(state, action) {
  const p = state.production;
  if (!p) return state;
  const admin = [
    'PROD_CREATE',
    'PROD_ADVANCE',
    'PROD_ASSIGN',
    'PROD_FINISH',
    'PROD_PROVIDER',
    'PROD_BILL',
    'PROD_ROUTE',
    'PROD_STATION',
    'PROD_OWNER',
    'PROD_TRACK',
    'PROD_FINISHING',
    'PROD_SUPPLY_OUT',
  ];
  const warehouse = ['PROD_RECEIVE', 'PROD_REPAIR', 'PROD_RECLASSIFY'];
  if (
    !(action.role === 'admin' && admin.includes(action.kind)) &&
    !(action.role === 'warehouse' && warehouse.includes(action.kind))
  )
    return state;
  const c = p.cuts.find((c) => c.id === action.cutId),
    a = c?.assignments.find((a) => a.id === action.assignmentId);
  const commit = (next, message, stock = state.stock, colorStock = state.colorStock) => ({
    ...state,
    stock,
    colorStock,
    production: next,
    history: [
      ...state.history,
      { id: `production-${action.cutId || 'providers'}`, actor: action.role, time: now(), text: message },
    ],
  });
  const update = (next, message, stock, colorStock) =>
    commit(
      { ...p, cuts: p.cuts.map((x) => (x.id === c.id ? { ...next, history: [...c.history, message] } : x)) },
      message,
      stock,
      colorStock,
    );
  const updateA = (next, message, stock, colorStock) =>
    update({ ...c, assignments: c.assignments.map((x) => (x.id === a.id ? next : x)) }, message, stock, colorStock);
  if (
    action.kind === 'PROD_CREATE' &&
    text(action.cutId) &&
    !p.cuts.some((c) => c.id === action.cutId.trim() || c.number === action.cutId.trim()) &&
    text(action.base) &&
    valid(action.quantities) &&
    total(action.quantities) > 0 &&
    ['CK', 'Maquila externa'].includes(action.origin) &&
    optText(action.code)
  ) {
    const route = cleanRoute(action.route);
    return commit(
      {
        ...p,
        cuts: [
          {
            id: action.cutId.trim(),
            base: action.base.trim(),
            code: (action.code || '').trim(),
            origin: action.origin,
            date: now().slice(0, 10),
            quantities: { ...action.quantities },
            stage: action.origin === 'CK' ? 'Trazo' : 'Cortado',
            ...(route
              ? {
                  route,
                  pre: Object.fromEntries(preStations.filter(([k]) => route[k]).map(([k]) => [k, blankStation()])),
                }
              : {}),
            assignments: [],
            history: ['Corte registrado sin referencias finales.'],
          },
          ...p.cuts,
        ],
      },
      `Corte ${action.cutId} registrado.`,
    );
  }
  if (action.kind === 'PROD_PROVIDER') {
    const v = action.provider;
    if (
      !v ||
      !text(v.name) ||
      !['Satélite', 'Maquila externa'].includes(v.type) ||
      !['document', 'phone', 'address'].every((k) => typeof v[k] === 'string' && v[k].length <= 200) ||
      !v.rates ||
      typeof v.rates !== 'object'
    )
      return state;
    const rates = Object.fromEntries(Object.entries(v.rates).filter(([, n]) => n !== '' && n !== 0 && n != null));
    if (!Object.entries(rates).every(([ref, n]) => text(ref) && Number.isSafeInteger(n) && n > 0 && n <= 10000000))
      return state;
    const old = p.providers.find((x) => x.id === v.id);
    if (old && old.type !== v.type) return state;
    const provider = {
      ...(old || {}),
      id: old?.id || `provider-${p.providers.length + 1}`,
      name: v.name.trim(),
      type: v.type,
      document: v.document.trim(),
      phone: v.phone.trim(),
      address: v.address.trim(),
      rates,
    };
    return commit(
      { ...p, providers: old ? p.providers.map((x) => (x.id === old.id ? provider : x)) : [...p.providers, provider] },
      `Datos y tarifas guardados: ${provider.name}.`,
    );
  }
  if (
    action.kind === 'PROD_OWNER' &&
    stationLabel[action.station] &&
    typeof action.name === 'string' &&
    action.name.length <= 200
  )
    return commit(
      { ...p, owners: { ...p.owners, [action.station]: action.name.trim() } },
      `Encargado de ${stationLabel[action.station]}: ${action.name.trim() || 'sin definir'}.`,
    );
  if (action.kind === 'PROD_SUPPLY_OUT') {
    const cat = real.supplies.find((x) => x.name === action.category),
      item = cat?.items.find((i) => i.r === action.ref),
      size = cat?.bySize ? action.size : undefined;
    if (
      !item ||
      (cat.bySize && !(size in item.sizes)) ||
      !Number.isSafeInteger(action.qty) ||
      action.qty <= 0 ||
      action.qty > 1000000 ||
      !text(action.destination) ||
      !text(action.owner) ||
      !optText(action.note)
    )
      return state;
    const left = supplyAvailable(p, cat.name, item, size);
    if (left != null && action.qty > left) return state;
    const out = clean({
      id: `SAL-${(p.supplyOuts || []).length + 1}`,
      cutId: c?.id,
      at: now(),
      category: cat.name,
      ref: item.r,
      size,
      qty: action.qty,
      price: item.p || 0,
      destination: action.destination.trim(),
      owner: action.owner.trim(),
      note: (action.note || '').trim(),
    });
    return commit(
      { ...p, supplyOuts: [...(p.supplyOuts || []), out] },
      `Salida de insumo ${cat.name} ${item.r}: ${out.qty} para ${out.destination}.`,
    );
  }
  if (!c || c.companion) return state;
  if (action.kind === 'PROD_ROUTE') {
    const r = cleanRoute(action.route);
    if (!r) return state;
    if (!c.route) {
      if (c.assignments.length) return state;
      return update(
        {
          ...c,
          route: r,
          pre: Object.fromEntries(preStations.filter(([k]) => r[k]).map(([k]) => [k, blankStation()])),
        },
        `Ruta definida: ${routeText(r)}.`,
      );
    }
    if (
      preStations.some(
        ([k]) => r[k] !== c.route[k] && (c.assignments.length || (c.pre?.[k] && c.pre[k].status !== 'Pendiente')),
      )
    )
      return state;
    if (r.tintoreria !== c.route.tintoreria && c.assignments.some((a) => a.stage !== 'Satélite')) return state;
    if (
      r.termo !== c.route.termo &&
      c.assignments.some((a) => ['Terminación', 'Terminado', 'En bodega'].includes(a.stage))
    )
      return state;
    return update(
      {
        ...c,
        route: r,
        pre: Object.fromEntries(preStations.filter(([k]) => r[k]).map(([k]) => [k, c.pre?.[k] || blankStation()])),
      },
      `Ruta actualizada: ${routeText(r)}.`,
    );
  }
  if (action.kind === 'PROD_STATION') {
    const k = action.station,
      st = c.route && c.pre?.[k];
    if (!st) return state;
    const label = stationLabel[k],
      save = (next, message) => update({ ...c, pre: { ...c.pre, [k]: next } }, message);
    if (action.move === 'start' && currentPre(c) === k && st.status === 'Pendiente' && text(action.owner))
      return save(
        { ...st, status: 'En proceso', owner: action.owner.trim(), startedAt: now() },
        `${label}: inicia a cargo de ${action.owner.trim()}.`,
      );
    if (
      action.move === 'log' &&
      st.status === 'En proceso' &&
      Number.isSafeInteger(action.qty) &&
      action.qty > 0 &&
      st.logs.reduce((n, l) => n + l.qty, 0) + action.qty <= total(c.quantities) &&
      text(action.owner) &&
      optText(action.note) &&
      (action.stitches == null || count(action.stitches, 10000000))
    )
      return save(
        {
          ...st,
          logs: [
            ...st.logs,
            clean({
              at: now(),
              qty: action.qty,
              owner: action.owner.trim(),
              note: (action.note || '').trim(),
              stitches: action.stitches ?? undefined,
            }),
          ],
        },
        `${label}: avance de ${action.qty} prendas registrado por ${action.owner.trim()}.`,
      );
    if (action.move === 'step' && k === 'estampado' && st.status === 'En proceso') {
      const next = printSteps.find(([x]) => !st.steps?.[x]);
      if (!next || next[0] !== action.step) return state;
      return save(
        { ...st, steps: { ...st.steps, [next[0]]: now() } },
        `Estampado: ${next[1].toLowerCase()} completado.`,
      );
    }
    if (action.move === 'detail' && st.status !== 'Entregado' && action.patch && typeof action.patch === 'object') {
      const allowed = {
          inks: (v) => count(v, 1000),
          stitches: (v) => count(v, 10000000),
          crafts: (v) => typeof v === 'string' && v.length <= 200,
          note: (v) => typeof v === 'string' && v.length <= 200,
        },
        keys = Object.keys(action.patch);
      if (!keys.length || !keys.every((x) => allowed[x]?.(action.patch[x]))) return state;
      return save(
        {
          ...st,
          ...Object.fromEntries(
            keys.map((x) => [x, typeof action.patch[x] === 'string' ? action.patch[x].trim() : action.patch[x]]),
          ),
        },
        `${label}: datos de la estación actualizados.`,
      );
    }
    if (
      action.move === 'finish' &&
      st.status === 'En proceso' &&
      (k !== 'estampado' || printSteps.every(([x]) => st.steps?.[x]))
    )
      return save(
        { ...st, status: 'Entregado', finishedAt: now() },
        `${label}: entregado. Pasa a la siguiente estación.`,
      );
    return state;
  }
  if (action.kind === 'PROD_ADVANCE') {
    if (!a && c.origin === 'CK' && ['Trazo', 'Corte'].includes(c.stage))
      return update(
        { ...c, stage: c.stage === 'Trazo' ? 'Corte' : 'Cortado', ...(c.stage === 'Corte' ? { cutAt: now() } : {}) },
        c.stage === 'Trazo' ? 'Trazo aprobado. Pasa a Corte.' : 'Corte realizado. Disponible para asignar.',
      );
    if (a && ['Satélite', 'Tintorería', 'Fábrica'].includes(a.stage)) {
      let stage = { Satélite: 'Tintorería', Tintorería: 'Fábrica', Fábrica: 'Terminación' }[a.stage];
      if (c.route) {
        if (a.stage === 'Satélite') {
          if (c.route.tintoreria == null) return state;
          if (!c.route.tintoreria) stage = 'Fábrica';
        }
        if (a.stage === 'Fábrica' && !finishingDone(c, a)) return state;
      }
      return updateA(
        { ...a, stage, dates: { ...a.dates, [stage]: now() } },
        `${a.id}: ${a.stage === 'Fábrica' && c.route ? 'labores de terminación' : a.stage} completado. Pasa a ${stage === 'Fábrica' && c.route ? 'recepción en terminación' : stage}.`,
      );
    }
    return state;
  }
  if (
    action.kind === 'PROD_ASSIGN' &&
    c.stage === 'Cortado' &&
    preDone(c) &&
    valid(action.quantities) &&
    total(action.quantities) > 0
  ) {
    const provider = p.providers.find((x) => x.id === action.providerId);
    if (!provider || provider.type !== (c.origin === 'CK' ? 'Satélite' : 'Maquila externa')) return state;
    if (
      allSizes.some(
        (s) => q(action.quantities, s) > q(c.quantities, s) - c.assignments.reduce((n, a) => n + q(a.quantities, s), 0),
      )
    )
      return state;
    const next = {
      id: `${c.id}-A${c.assignments.length + 1}`,
      providerId: provider.id,
      quantities: { ...action.quantities },
      stage: 'Satélite',
      outputs: [],
      bill: null,
      dates: { Satélite: now() },
    };
    return update(
      { ...c, assignments: [...c.assignments, next] },
      `${next.id}: ${total(action.quantities)} prendas asignadas a ${provider.name}.`,
    );
  }
  if (!a) return state;
  if (action.kind === 'PROD_TRACK' && !a.bill && action.patch && typeof action.patch === 'object') {
    const texts = ['remOut', 'remIn', 'tint', 'tRemIn', 'tRemOut', 'colors', 'obs'],
      ints = ['back', 'tQtyIn', 'tQtyOut', 'inks'],
      keys = Object.keys(action.patch);
    if (
      !keys.length ||
      !keys.every((k) =>
        texts.includes(k)
          ? typeof action.patch[k] === 'string' && action.patch[k].length <= 200
          : ints.includes(k) && count(action.patch[k]),
      )
    )
      return state;
    return updateA(
      {
        ...a,
        track: {
          ...a.track,
          ...Object.fromEntries(
            keys.map((k) => [k, typeof action.patch[k] === 'string' ? action.patch[k].trim() : action.patch[k]]),
          ),
        },
      },
      `${a.id}: seguimiento de remisiones y cantidades actualizado.`,
    );
  }
  if (action.kind === 'PROD_FINISHING' && c.route && a.stage === 'Fábrica') {
    const f = a.finishing;
    if (
      action.move === 'receive' &&
      !f &&
      Number.isSafeInteger(action.qty) &&
      action.qty > 0 &&
      action.qty <= total(a.quantities) &&
      optText(action.place)
    )
      return updateA(
        {
          ...a,
          finishing: {
            receivedAt: now(),
            qty: action.qty,
            place: (action.place || '').trim(),
            floorAt: null,
            tasks: {},
          },
        },
        `${a.id}: terminación recibió ${action.qty} prendas${action.place?.trim() ? ` en ${action.place.trim()}` : ''}. En espera de pasar al piso.`,
      );
    if (action.move === 'floor' && f && !f.floorAt)
      return updateA({ ...a, finishing: { ...f, floorAt: now() } }, `${a.id}: prendas en el piso de terminación.`);
    if (
      action.move === 'task' &&
      f?.floorAt &&
      tasksFor(c).some(([k]) => k === action.task) &&
      ['En proceso', 'Hecho'].includes(action.status) &&
      text(action.owner) &&
      optText(action.a) &&
      optText(action.b)
    ) {
      const prev = f.tasks[action.task];
      if (prev?.status === 'Hecho') return state;
      const task = clean({
        status: action.status,
        owner: action.owner.trim(),
        a: (action.a || '').trim(),
        b: (action.b || '').trim(),
        startedAt: prev?.startedAt || now(),
        doneAt: action.status === 'Hecho' ? now() : undefined,
      });
      return updateA(
        { ...a, finishing: { ...f, tasks: { ...f.tasks, [action.task]: task } } },
        `${a.id}: ${stationLabel[action.task]} ${action.status === 'Hecho' ? 'terminado' : 'en proceso'} · ${task.owner}.`,
      );
    }
    return state;
  }
  if (
    action.kind === 'PROD_FINISH' &&
    a.stage === 'Terminación' &&
    Array.isArray(action.outputs) &&
    action.outputs.length > 0
  ) {
    const provider = p.providers.find((x) => x.id === a.providerId);
    const rateOf = (o) =>
      provider?.rates[o.ref] ||
      (c.route && Number.isSafeInteger(o.rate) && o.rate > 0 && o.rate <= 10000000 ? o.rate : 0);
    if (
      action.outputs.some(
        (o) =>
          !(productionRefs.includes(o.ref) || (c.route && text(o.ref) && o.ref.length <= 30)) ||
          !text(o.color) ||
          !text(o.finish) ||
          !valid(o.quantities) ||
          !total(o.quantities) ||
          !rateOf(o),
      )
    )
      return state;
    if (allSizes.some((s) => action.outputs.reduce((n, o) => n + q(o.quantities, s), 0) !== q(a.quantities, s)))
      return state;
    const outputs = action.outputs.map((o, i) => ({
      id: `${a.id}-${i + 1}`,
      ref: o.ref.trim(),
      color: o.color.trim(),
      finish: o.finish.trim(),
      rate: rateOf(o),
      quantities: { ...o.quantities },
      receipt: null,
    }));
    return updateA(
      { ...a, stage: 'Terminado', outputs, dates: { ...a.dates, Terminado: now() } },
      `${a.id}: terminación distribuida en ${outputs.map((o) => `${o.ref}: ${total(o.quantities)}`).join(' / ')}. Tarifas fijadas por referencia y proveedor.`,
    );
  }
  const o = a.outputs.find((o) => o.id === action.outputId);
  const keep = (counts) =>
    Object.fromEntries(Object.entries(counts).filter(([s, n]) => n > 0 || legacySizes.includes(s)));
  const receiveStock = (counts) => ({
    ...state.stock,
    [o.ref]: {
      ...state.stock[o.ref],
      ...Object.fromEntries(Object.keys(keep(counts)).map((s) => [s, q(state.stock[o.ref], s) + counts[s]])),
    },
  });
  if (
    action.kind === 'PROD_RECEIVE' &&
    action.verified === true &&
    a.stage === 'Terminado' &&
    o &&
    !o.receipt &&
    valid(action.good) &&
    valid(action.repair) &&
    valid(action.promotion) &&
    allSizes.every((s) => q(action.good, s) + q(action.repair, s) + q(action.promotion, s) === q(o.quantities, s))
  ) {
    const receipt = {
      good: { ...action.good },
      repair: { ...action.repair },
      promotion: { ...action.promotion },
      corrected: Object.fromEntries(Object.keys(o.quantities).map((s) => [s, 0])),
      receivedAt: now(),
    };
    return updateA(
      { ...a, outputs: a.outputs.map((x) => (x.id === o.id ? { ...o, receipt } : x)) },
      `${o.ref}: ${total(action.good)} aptas, ${total(action.repair)} a corrección y ${total(action.promotion)} a promoción.`,
      receiveStock(action.good),
      addColorQuantities(state.colorStock, o.ref, o.color, keep(action.good)),
    );
  }
  if (
    action.kind === 'PROD_RECLASSIFY' &&
    o?.receipt &&
    !a.bill &&
    allSizes.includes(action.size) &&
    Number.isSafeInteger(action.quantity) &&
    action.quantity > 0 &&
    action.quantity <= q(o.receipt.promotion, action.size)
  ) {
    const s = action.size,
      n = action.quantity,
      r = o.receipt;
    const receipt = {
      ...r,
      repair: { ...r.repair, [s]: q(r.repair, s) + n },
      promotion: { ...r.promotion, [s]: r.promotion[s] - n },
    };
    return updateA(
      { ...a, outputs: a.outputs.map((x) => (x.id === o.id ? { ...o, receipt } : x)) },
      `${o.ref} talla ${s}: ${n} prendas de promoción enviadas a corrección. No cambia inventario.`,
    );
  }
  if (
    action.kind === 'PROD_REPAIR' &&
    o?.receipt &&
    allSizes.includes(action.size) &&
    Number.isSafeInteger(action.quantity) &&
    action.quantity > 0 &&
    action.quantity <= q(o.receipt.repair, action.size)
  ) {
    const s = action.size,
      n = action.quantity,
      r = o.receipt;
    const receipt = {
      ...r,
      good: { ...r.good, [s]: q(r.good, s) + n },
      repair: { ...r.repair, [s]: r.repair[s] - n },
      corrected: { ...r.corrected, [s]: q(r.corrected, s) + n },
    };
    return updateA(
      { ...a, outputs: a.outputs.map((x) => (x.id === o.id ? { ...o, receipt } : x)) },
      `${o.ref} talla ${s}: ${n} prendas corregidas regresaron a fábrica y se incorporaron al inventario.`,
      { ...state.stock, [o.ref]: { ...state.stock[o.ref], [s]: q(state.stock[o.ref], s) + n } },
      addColorQuantities(state.colorStock, o.ref, o.color, { [s]: n }),
    );
  }
  if (action.kind === 'PROD_BILL' && payable(a) && !a.bill && optText(action.notes)) {
    const provider = p.providers.find((x) => x.id === a.providerId);
    if (!text(provider?.document)) return state;
    const bill = {
      code: `CC-${a.id}`,
      supplier: provider.name,
      supplierId: provider.document,
      payer: 'Crazy Kids',
      cut: cutNumber(c),
      assignment: a.id,
      date: now(),
      lines: a.outputs.map((o) => ({
        ref: o.ref,
        color: o.color,
        quantity: total(o.quantities),
        rate: o.rate,
        total: total(o.quantities) * o.rate,
      })),
      total: assignmentAmount(a),
      notes: (action.notes || '').trim(),
    };
    return updateA({ ...a, bill }, `Cuenta ${bill.code} preparada por ${bill.total} COP. Pendiente de firma y pago.`);
  }
  return state;
}

// Dónde está cada corte. Un corte repartido entre satélites puede estar en varias estaciones.
export function cutStations(c) {
  if (c.companion) return [];
  if (c.closed) return ['bodega'];
  if (c.stage !== 'Cortado') return ['corte'];
  const k = currentPre(c);
  if (k) return [k];
  const keys = new Set();
  if (unassigned(c) > 0) keys.add('asignar');
  for (const a of c.assignments)
    keys.add(
      {
        Satélite: 'satelite',
        Tintorería: 'tintoreria',
        Fábrica: 'terminacion',
        Terminación: 'terminacion',
        Terminado: a.outputs.length && a.outputs.every((o) => o.receipt) ? 'bodega' : 'recibir',
        'En bodega': 'bodega',
      }[a.stage],
    );
  return [...keys];
}
export function stageName(a, c) {
  if (a.stage === 'En bodega') return 'En bodega';
  if (a.stage === 'Satélite' && a.imported && a.track?.back > 0 && !c.sheet?.estado && !a.dates?.Satélite)
    return 'Devuelto por satélite · etapa sin registrar';
  if (!c.route) return a.stage;
  if (a.stage === 'Fábrica')
    return !a.finishing
      ? 'Terminación · por recibir'
      : !a.finishing.floorAt
        ? 'Terminación · en espera'
        : 'Terminación · en piso';
  if (a.stage === 'Terminación') return 'Terminación · definir referencias';
  if (a.stage === 'Terminado') return a.outputs.every((o) => o.receipt) ? 'En bodega' : 'Por recibir en Bodega';
  return a.stage;
}
export function cutLocations(c) {
  if (c.companion) return ['Acompaña al corte principal'];
  if (c.closed) return [c.closed];
  if (c.stage !== 'Cortado') return [c.stage];
  const k = currentPre(c);
  if (k) return [`${stationLabel[k]} · ${c.pre[k].status === 'En proceso' ? 'en proceso' : 'en espera'}`];
  const out = [...new Set(c.assignments.map((a) => stageName(a, c)))];
  if (unassigned(c) > 0) out.unshift('Por asignar');
  return out;
}

export function assignmentStatus(a, c) {
  const waiting = a.outputs.filter((o) => !o.receipt).reduce((n, o) => n + total(o.quantities), 0);
  const repairs = a.outputs.reduce((n, o) => n + (o.receipt ? total(o.receipt.repair) : 0), 0);
  const promotion = a.outputs.reduce((n, o) => n + (o.receipt ? total(o.receipt.promotion) : 0), 0);
  if (a.bill)
    return {
      label: 'Cuenta preparada',
      owner: 'Administración',
      next: 'Recoger firma y gestionar el pago fuera del demo.',
    };
  if (a.stage === 'En bodega')
    return {
      label: 'En bodega',
      owner: 'Bodega',
      next: 'Registrado en bodega según SEGUIMIENTO 2026. No suma al inventario de la demo.',
    };
  if (c?.route && a.stage !== 'Terminado') {
    if (a.stage === 'Satélite')
      return {
        label: stageName(a, c),
        owner: 'Proveedor',
        next:
          c.route.tintoreria == null
            ? 'Define si el corte lleva tintorería antes de avanzar.'
            : `Recibir del satélite y enviar a ${c.route.tintoreria ? 'tintorería' : 'terminación'}.`,
      };
    if (a.stage === 'Tintorería')
      return {
        label: 'Tintorería',
        owner: a.track?.tint || 'Tintorería',
        next: 'Recibir de tintorería y entregar a terminación.',
      };
    if (a.stage === 'Fábrica') {
      const left = a.finishing?.floorAt
        ? tasksFor(c)
            .filter(([k]) => a.finishing.tasks[k]?.status !== 'Hecho')
            .map(([, l]) => l)
        : [];
      return {
        label: stageName(a, c),
        owner: 'Terminación',
        next: !a.finishing
          ? 'Registrar la recepción de las prendas que llegan del proceso anterior.'
          : !a.finishing.floorAt
            ? `Recibido${a.finishing.place ? ` en ${a.finishing.place}` : ''}. Pasar las prendas al piso de terminación.`
            : left.length
              ? `Labores pendientes: ${left.join(', ')}.`
              : 'Labores completas. Definir referencias finales.',
      };
    }
    return { label: stageName(a, c), owner: 'Terminación', next: 'Definir referencias, colores y acabados.' };
  }
  if (a.stage !== 'Terminado')
    return {
      label: a.stage,
      owner: a.stage === 'Satélite' ? 'Proveedor' : a.stage === 'Tintorería' ? 'Tintorería' : 'Fábrica',
      next:
        a.stage === 'Terminación'
          ? 'Definir referencias, colores y acabados.'
          : `Completar ${a.stage} y entregar a la siguiente etapa.`,
    };
  if (waiting)
    return {
      label: 'Producción terminada',
      owner: 'Bodega',
      next: `Recibir ${waiting} prendas pendientes.`,
      waiting,
      repairs,
      promotion,
    };
  if (repairs)
    return {
      label: 'Recibido con pendientes',
      owner: 'Fábrica y Bodega',
      next: `Faltan ${repairs} prendas por corregir.${promotion ? ` Hay ${promotion} en promoción; se pagan normal al satélite.` : ''}`,
      repairs,
      promotion,
    };
  return {
    label: 'Recepción completa',
    owner: 'Administración',
    next: promotion
      ? `Preparar la cuenta. ${promotion} prendas quedaron en promoción: se pagan normal y cualquier negociación va en observaciones de pago.`
      : 'Revisar datos del proveedor y preparar la cuenta.',
    promotion,
  };
}

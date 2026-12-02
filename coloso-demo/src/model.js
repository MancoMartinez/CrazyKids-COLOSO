import {
  initialOperations,
  practiceOperations,
  normalizeOperations,
  operationsReducer,
  liveSalesOperations,
} from './operationsModel.js';
export const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const money = (value) => COP.format(Number.isFinite(value) ? value : 0);
export const number = (value) => new Intl.NumberFormat('es-CO').format(value);
export const products = [
  {
    id: 'CK-1042',
    name: 'Camiseta de algodón',
    category: 'Básicos',
    price: 11500,
    min: 6,
    colors: ['Blanco', 'Rosa'],
    tint: '#ebe7fa',
    icon: 'shirt',
    sizes: ['2', '4', '6', '8', '10'],
  },
  {
    id: 'CK-1210',
    name: 'Conjunto deportivo',
    category: 'Conjuntos',
    price: 28900,
    min: 6,
    colors: ['Marino', 'Verde'],
    tint: '#e5ebd9',
    icon: 'shirt',
    sizes: ['2', '4', '6', '8', '10'],
  },
  {
    id: 'CK-1120',
    name: 'Body de algodón',
    category: 'Bebé',
    price: 9800,
    min: 12,
    colors: ['Marfil', 'Celeste'],
    tint: '#f7ebca',
    icon: 'baby',
    sizes: ['0-3M', '3-6M', '6-9M', '9-12M', '12-18M'],
  },
];
export const stages = [
  'Nuevo lead',
  'Contactado',
  'Interesado',
  'Cotización enviada',
  'Pendiente de pago',
  'Venta exitosa',
  'Cliente recurrente',
];
export const journey = [
  {
    title: 'Recibe el contacto',
    view: 'inbox',
    actor: 'Cliente y bot',
    status: 'Base existente',
    benefit: 'Captura el perfil una vez. Entrega contexto al asesor.',
    action: 'Completar perfil',
  },
  {
    title: 'Entrega el catálogo',
    view: 'inbox',
    actor: 'Asesor',
    status: 'Enlace automático propuesto',
    benefit: 'Abre un catálogo personal desde la misma conversación.',
    action: 'Compartir catálogo',
  },
  {
    title: 'Arma el pedido',
    view: 'catalog',
    actor: 'Cliente',
    status: 'Base existente',
    benefit: 'Valida la curva por referencia. Conserva talla, color y cantidad.',
    action: 'Enviar pedido',
  },
  {
    title: 'Cotiza con contexto',
    view: 'orders',
    actor: 'Asesor',
    status: 'Base existente',
    benefit: 'Consulta el pedido completo. Registra la cotización y su fecha.',
    action: 'Enviar cotización',
  },
  {
    title: 'Confirma la compra',
    view: 'orders',
    actor: 'Asesor',
    status: 'Base existente',
    benefit: 'Registra la aceptación. Lleva el cliente a pendiente de pago.',
    action: 'Confirmar pedido',
  },
  {
    title: 'Verifica el pago',
    view: 'orders',
    actor: 'Asesor',
    status: 'Validación humana',
    benefit: 'Comprueba el ingreso antes de cerrar la venta.',
    action: 'Registrar pago',
  },
  {
    title: 'Prepara las prendas',
    view: 'logistics',
    actor: 'Operaciones',
    status: 'Propuesta',
    benefit: 'Entrega a bodega el detalle exacto. Separa venta y despacho.',
    action: 'Iniciar preparación',
  },
  {
    title: 'Comparte el despacho',
    view: 'logistics',
    actor: 'Operaciones',
    status: 'Propuesta',
    benefit: 'Relaciona transportadora, guía y pedido. Informa al cliente.',
    action: 'Registrar despacho',
  },
  {
    title: 'Confirma la entrega',
    view: 'logistics',
    actor: 'Operaciones',
    status: 'Propuesta',
    benefit: 'Cierra la entrega. Activa el seguimiento para la siguiente compra.',
    action: 'Confirmar entrega',
  },
  {
    title: 'Activa la recompra',
    view: 'retention',
    actor: 'Cliente y asesor',
    status: 'Propuesta',
    benefit: 'Recupera el pedido anterior. Confirma precios y disponibilidad otra vez.',
    action: 'Repetir pedido',
  },
  {
    title: 'Mide el ciclo',
    view: 'overview',
    actor: 'Dirección',
    status: 'Escenario completo',
    benefit: 'Consulta la venta, la entrega y la nueva intención de compra en un mismo historial.',
    action: 'Revisar resultados',
  },
];
export function initialState() {
  return {
    operations: initialOperations(),
    version: 1,
    step: 0,
    profile: {
      name: 'Valentina',
      store: 'Pequeños Pasos',
      city: 'Medellín',
      type: 'Mayorista',
      urgency: 'Esta semana',
      returning: 'Primera compra',
    },
    owner: 'Ana María',
    catalog: {},
    stock: { 'CK-1042': 120, 'CK-1210': 84, 'CK-1120': 240 },
    integration: { software: 'Por definir', reserved: false, invoice: null },
    target: 500000,
    probability: 35,
    cart: {},
    order: null,
    history: [],
    quoteWaiting: false,
    reminder: false,
    automation: { quote: true, repeat: true, collection: false },
    carrier: 'Transportadora demo',
    tracking: 'DEMO-2048',
    packed: [],
    repeat: null,
    consent: true,
  };
}
export function currentProducts(state) {
  return products.map((p) => ({ ...p, price: state.catalog?.[p.id]?.price ?? p.price }));
}
export function cartSummary(cart, catalog = products) {
  const lines = catalog
    .map((p) => {
      const entries = Object.entries(cart).filter(([key]) => key.startsWith(p.id + '|'));
      const units = entries.reduce((sum, [, value]) => sum + value, 0);
      return { ...p, units, total: units * p.price, entries };
    })
    .filter((p) => p.units > 0);
  return {
    lines,
    units: lines.reduce((n, p) => n + p.units, 0),
    total: lines.reduce((n, p) => n + p.total, 0),
    valid: lines.length > 0 && lines.every((p) => p.units >= p.min),
    missing: lines.filter((p) => p.units < p.min),
  };
}
export function commercialStage(state) {
  if (state.step >= 10) return 6;
  if (state.step >= 6) return 5;
  if (state.step >= 5) return 4;
  if (state.step >= 4) return 3;
  if (state.step >= 3) return 2;
  if (state.step >= 2) return 1;
  return 0;
}
function record(state, title, actor, extra = {}) {
  return {
    ...state,
    ...extra,
    history: [
      ...state.history,
      { id: `${Date.now()}-${state.history.length}`, time: new Date().toISOString(), title, actor },
    ],
  };
}
export function demoReducer(state, action) {
  if (action.type === 'OPS_PRACTICE_START')
    return state.operationsBackup
      ? state
      : {
          ...state,
          operationsBackup: normalizeOperations(state.operations),
          operations: practiceOperations(),
          operationsTourStep: 0,
        };
  if (action.type === 'OPS_PRACTICE_RESTART')
    return state.operationsBackup ? { ...state, operations: practiceOperations(), operationsTourStep: 0 } : state;
  if (action.type === 'OPS_PRACTICE_END') {
    if (!state.operationsBackup) return state;
    const { operationsBackup, operationsTourStep, liveSales, ...rest } = state;
    return { ...rest, operations: operationsBackup };
  }
  // En vivo de Ventas: respalda los datos del navegador una sola vez y arranca con datos limpios de demostración.
  if (action.type === 'OPS_LIVE_START') {
    const { operationsTourStep, ...rest } = state;
    const operations = liveSalesOperations();
    return {
      ...rest,
      operationsBackup: state.operationsBackup || normalizeOperations(state.operations),
      operations,
      liveSales: { step: 0, baseline: operations.orders.map((o) => o.id), startedAt: new Date().toISOString() },
    };
  }
  if (action.type === 'OPS_LIVE_STEP')
    return state.liveSales && Number.isInteger(action.index) && action.index >= 0 && action.index < 40
      ? { ...state, liveSales: { ...state.liveSales, step: action.index } }
      : state;
  if (action.type === 'OPS_TOUR_STEP')
    return state.operationsBackup && Number.isInteger(action.index) && action.index >= 0 && action.index < 11
      ? { ...state, operationsTourStep: action.index }
      : state;
  if (state.operationsBackup && ['RESET', 'CLEAR', 'START'].includes(action.type)) return state;

  if (action.type === 'CLEAR') return { ...initialState(), empty: true };
  if (action.type === 'START' && state.empty) return initialState();
  if (action.type === 'RESET') return initialState();
  if (action.type === 'OPS_EXAMPLES') {
    const operations = normalizeOperations(state.operations);
    return operations === state.operations ? state : { ...state, operations };
  }
  if (action.type === 'OPS') {
    const before = normalizeOperations(state.operations);
    const operations = operationsReducer(before, action);
    return operations === before ? state : { ...state, operations };
  }
  if (state.empty) return state;
  if (action.type === 'PROFILE') return { ...state, profile: { ...state.profile, [action.key]: action.value } };
  if (action.type === 'ASSIGN' && ['Ana María', 'Camilo'].includes(action.value) && action.value !== state.owner)
    return record(
      state,
      `${action.value} asumió la atención de la tienda. El historial permanece disponible.`,
      'Dirección',
      { owner: action.value },
    );
  if (
    action.type === 'CATALOG_PRICE' &&
    products.some((p) => p.id === action.id) &&
    Number.isFinite(Number(action.value)) &&
    Number(action.value) > 0
  )
    return { ...state, catalog: { ...state.catalog, [action.id]: { price: Math.floor(Number(action.value)) } } };
  if (action.type === 'METRIC_SETTING')
    return {
      ...state,
      [action.key]: Math.max(0, Math.min(action.key === 'probability' ? 100 : 1000000000, Number(action.value) || 0)),
    };
  if (action.type === 'SOFTWARE') return { ...state, integration: { ...state.integration, software: action.value } };
  if (
    action.type === 'RESERVE' &&
    state.step >= 5 &&
    !state.integration.reserved &&
    state.order.lines.every((p) => state.stock[p.id] >= p.units)
  ) {
    const stock = { ...state.stock };
    state.order.lines.forEach((p) => {
      stock[p.id] -= p.units;
    });
    return record(state, 'La integración simuló la reserva del pedido en inventario.', 'Inventario propuesto', {
      stock,
      integration: { ...state.integration, reserved: true },
    });
  }
  if (
    action.type === 'INVOICE' &&
    state.step >= 6 &&
    state.integration.software !== 'Por definir' &&
    !state.integration.invoice
  )
    return record(state, 'La integración creó el borrador contable DEMO-F2048.', 'Facturación propuesta', {
      integration: { ...state.integration, invoice: 'DEMO-F2048' },
    });
  if (action.type === 'QUANTITY' && state.step <= 2) {
    const value = Math.max(0, Math.min(99, Math.floor(Number(action.value) || 0)));
    return { ...state, cart: { ...state.cart, [action.key]: value } };
  }
  if (action.type === 'FILL_CURVE' && state.step <= 2) {
    const p = products.find((p) => p.id === action.id);
    if (!p) return state;
    const cart = { ...state.cart };
    p.colors.forEach((color) =>
      p.sizes.forEach((size) => {
        cart[`${p.id}|${color}|${size}`] = 0;
      }),
    );
    p.sizes.forEach((size, i) => {
      cart[`${p.id}|${p.colors[0]}|${size}`] =
        Math.floor(p.min / p.sizes.length) + (i < p.min % p.sizes.length ? 1 : 0);
    });
    return { ...state, cart };
  }
  if (
    action.type === 'QUALIFY' &&
    state.step === 0 &&
    state.profile.name.trim() &&
    state.profile.store.trim() &&
    state.profile.city.trim() &&
    state.profile.type === 'Mayorista'
  )
    return record(state, 'El bot creó la ficha y avisó al asesor.', 'Bot', { step: 1 });
  if (action.type === 'SHARE' && state.step === 1)
    return record(state, 'El asesor compartió el catálogo personal y registró el contacto.', 'Asesor', { step: 2 });
  if (action.type === 'ORDER' && state.step === 2) {
    const summary = cartSummary(state.cart, currentProducts(state));
    if (!summary.valid) return state;
    return record(state, 'El catálogo registró el pedido CK-D2048. El cliente pasó a interesado.', 'Catálogo', {
      step: 3,
      order: { code: 'CK-D2048', ...summary },
    });
  }
  if (action.type === 'QUOTE' && state.step === 3)
    return record(state, 'El asesor envió la cotización. El CRM actualizó la etapa.', 'Asesor', { step: 4 });
  if (action.type === 'WAIT' && state.step === 4 && !state.quoteWaiting)
    return record(state, 'La simulación avanzó 48 horas sin respuesta a la cotización.', 'Reloj demo', {
      quoteWaiting: true,
    });
  if (
    action.type === 'REMIND' &&
    state.step === 4 &&
    state.quoteWaiting &&
    state.automation.quote &&
    state.consent &&
    !state.reminder
  )
    return record(
      state,
      'La regla de seguimiento simuló un recordatorio con plantilla aprobada.',
      'Automatización propuesta',
      { reminder: true },
    );
  if (action.type === 'CONFIRM' && state.step === 4)
    return record(state, 'El asesor confirmó el pedido. El CRM marcó pendiente de pago.', 'Asesor', { step: 5 });
  if (action.type === 'PAY' && state.step === 5 && action.verified)
    return record(state, 'El asesor verificó el ingreso y registró la venta exitosa.', 'Asesor', { step: 6 });
  if (action.type === 'PREPARE' && state.step === 6)
    return record(state, 'Operaciones inició la preparación del pedido.', 'Bodega', { step: 7 });
  if (action.type === 'PACK' && state.step === 7)
    return {
      ...state,
      packed: state.packed.includes(action.id)
        ? state.packed.filter((id) => id !== action.id)
        : [...state.packed, action.id],
    };
  if (action.type === 'SHIPPING_FIELD') return { ...state, [action.key]: action.value };
  if (
    action.type === 'SHIP' &&
    state.step === 7 &&
    state.carrier.trim() &&
    state.tracking.trim() &&
    state.order.lines.every((p) => state.packed.includes(p.id))
  )
    return record(
      state,
      `Operaciones registró la guía ${state.tracking.trim()} y simuló el aviso de despacho.`,
      'Bodega',
      { step: 8 },
    );
  if (action.type === 'DELIVER' && state.step === 8)
    return record(
      state,
      'Operaciones confirmó la entrega. El sistema programó la revisión de recompra.',
      'Operaciones',
      { step: 9 },
    );
  if (action.type === 'REPEAT' && state.step === 9)
    return record(
      state,
      'La tienda solicitó repetir el pedido. El asesor registró al cliente como recurrente.',
      'Cliente y asesor',
      {
        step: 10,
        repeat: { code: 'CK-D2049', total: state.order.total, units: state.order.units, status: 'Por validar' },
      },
    );
  if (action.type === 'AUTOMATION')
    return { ...state, automation: { ...state.automation, [action.key]: !state.automation[action.key] } };
  if (action.type === 'CONSENT') return { ...state, consent: !state.consent };
  return state;
}
export function calculateImpact({ leads, ticket, current, lift, margin, monthly, investment }) {
  const values = [leads, ticket, current, lift, margin, monthly, investment].map(Number);
  if (values.some((v) => !Number.isFinite(v) || v < 0) || values[2] + values[3] > 100 || values[4] > 100) return null;
  const extraOrders = (values[0] * values[3]) / 100;
  const revenue = extraOrders * values[1];
  const contribution = (revenue * values[4]) / 100;
  const net = contribution - values[5];
  return { extraOrders, revenue, contribution, net, payback: net > 0 && values[6] > 0 ? values[6] / net : null };
}
export function readStored(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
export function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

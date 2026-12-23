// Qué parte del estado recibe cada área. Lo que no está aquí no sale del servidor: ocultarlo solo en la pantalla no
// protege nada, porque cualquiera puede abrir las herramientas del navegador.
//
//   Administración       todo, menos la llave de autorización
//   Ventas               pedidos, clientes, precios y surtidos; sin tarifas, cuentas ni fichas de costo
//   Corte y Producción   cortes, talleres e insumos; sin tarifas, cuentas, precios ni pedidos
//   Bodega               pedidos por empacar, inventario y recepción; sin precios ni costos
//   Local                sus remisiones, sus movimientos y sus surtidos, y los precios de venta; sin costos
//   Admin. de locales    surtidos e inventario de los tres locales; sin costos
//   Diseño               avisos del catálogo
import { llaveEnServidor } from '../dominio/reglas.js';

const sinDinero = (texto) => !/COP|\$/.test(texto);
const sinProduccion = { version: 2, providers: [], cuts: [], owners: {}, supplyOuts: [], programs: [] };

const cuentaOculta = (b) => b && { code: b.code, assignment: b.assignment, date: b.date, lines: [], total: 0 };
const asignacion = (a) => ({
  ...a,
  outputs: a.outputs.map((o) => ({ ...o, rate: 0 })),
  bill: cuentaOculta(a.bill) || null,
  ...(a.payments
    ? { payments: a.payments.map((x) => ({ id: x.id, part: x.part, date: x.date, voided: x.voided && {}, amount: 0 })) }
    : {}),
});
function produccionSinDinero(p) {
  return {
    ...p,
    providers: p.providers.map((v) => ({ ...v, rates: {}, ...(v.priceList ? { priceList: [] } : {}) })),
    cuts: p.cuts.map((c) => ({
      ...c,
      assignments: c.assignments.map(asignacion),
      history: c.history.filter(sinDinero),
    })),
    supplyOuts: (p.supplyOuts || []).map((o) => ({ ...o, price: 0 })),
  };
}
const articulo = (a, { precios = false, costo = false } = {}) => ({
  code: a.code,
  ref: a.ref,
  name: a.name,
  cost: costo ? a.cost : 0,
  prices: precios ? a.prices : {},
  ...(a.photo ? { photo: a.photo } : {}),
  ...(a.source ? { source: a.source } : {}),
});
const locales = (r, cambios) => ({
  version: r.version,
  base: r.base,
  stores: r.stores,
  lists: [],
  articles: [],
  stock: {},
  remissions: [],
  moves: [],
  clients: [],
  restocks: [],
  ...cambios,
});
const pedidoDeBodega = ({ payments, taxId, list, ...o }) => ({
  ...o,
  lines: o.lines.map(({ override, priceList, ...l }) => ({ ...l, price: 0 })),
});

const areas = {
  direction: (s) => s,
  sales: (s) => {
    const { costSheets, maquilaSheets, monthly, panel, ...r } = s.retail;
    return {
      orders: s.orders,
      stock: s.stock,
      colorStock: s.colorStock,
      locations: s.locations,
      clientFormats: s.clientFormats,
      designNotes: s.designNotes,
      history: s.history.filter((h) => ['sales', 'warehouse', 'demo'].includes(h.actor)),
      retail: r,
    };
  },
  admin: (s) => ({ production: produccionSinDinero(s.production) }),
  warehouse: (s) => ({
    orders: s.orders.filter((o) => ['En empaque', 'Incompleto', 'Despachado'].includes(o.status)).map(pedidoDeBodega),
    stock: s.stock,
    colorStock: s.colorStock,
    locations: s.locations,
    history: s.history.filter((h) => ['sales', 'warehouse', 'demo'].includes(h.actor) && sinDinero(h.text)),
    production: produccionSinDinero(s.production),
    retail: locales(s.retail, {
      articles: s.retail.articles.map((a) => articulo(a)),
      stock: s.retail.stock,
      restocks: s.retail.restocks,
    }),
  }),
  store: (s, u) => {
    const r = s.retail,
      mio = (x) => x.storeId === u.storeId;
    return {
      retail: locales(r, {
        lists: r.lists,
        articles: r.articles.map((a) => articulo(a, { precios: true })),
        stock: r.stock,
        clients: r.clients,
        remissions: r.remissions.filter(mio),
        moves: r.moves.filter((x) => mio(x) || x.toStoreId === u.storeId),
        restocks: r.restocks.filter(mio),
      }),
    };
  },
  storeadmin: (s) => ({
    retail: locales(s.retail, {
      lists: s.retail.lists,
      articles: s.retail.articles.map((a) => articulo(a, { precios: true })),
      stock: s.retail.stock,
      moves: s.retail.moves,
      restocks: s.retail.restocks,
    }),
  }),
  design: (s) => ({
    designNotes: s.designNotes,
    retail: locales(s.retail, { articles: s.retail.articles.map((a) => articulo(a)) }),
  }),
};

export function vistaDe(estado, usuario) {
  const { draft, authKey, ...s } = estado;
  return JSON.parse(
    JSON.stringify({
      version: s.version,
      examplesVersion: s.examplesVersion,
      distributionVersion: s.distributionVersion,
      colorVersion: s.colorVersion,
      orders: [],
      stock: {},
      colorStock: {},
      history: [],
      production: sinProduccion,
      retail: locales(s.retail),
      ...areas[usuario.role](s, usuario),
      authKey: llaveEnServidor,
    }),
  );
}

// Datos de referencia (insumos, tarifas y remisiones de proveedores) para cada área.
export function referenciaDe(datos, usuario) {
  const base = { source: datos.source, generated: datos.generated, sizes: datos.sizes };
  const { cuts, satellites, ...resto } = datos;
  if (usuario.role === 'direction') return resto;
  if (usuario.role !== 'admin') return base;
  const sinPrecio = ({ price, p, ...x }) => x;
  return {
    ...base,
    dyers: datos.dyers,
    states: datos.states,
    supplies: datos.supplies.map((c) => ({ ...c, items: c.items.map(sinPrecio) })),
    deliveries: datos.deliveries.map(sinPrecio),
    kardex: datos.kardex.map(sinPrecio),
  };
}

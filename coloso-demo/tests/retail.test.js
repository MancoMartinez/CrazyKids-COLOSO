import test from 'node:test';
import assert from 'node:assert/strict';
import { initialOperations, normalizeOperations, operationsReducer, curveFromText } from '../src/operationsModel.js';
import {
  parseCurve,
  findArticle,
  storeStock,
  saleTotals,
  storeNeeds,
  sellable,
  roundPrice,
  costOf,
} from '../src/retailModel.js';
import { users, userById } from '../src/users.js';
// Cada acción lleva el usuario de demostración y su área.
const act = (s, kind, args = {}, user = 'local-2281') =>
  operationsReducer(s, { role: userById(user).role, user, kind, ...args });
const sale = (over = {}) => ({
  storeId: '2281',
  list: 'Mayorista 1',
  seller: 'Martha',
  client: { name: '', taxId: '', phone: '', address: '' },
  lines: [
    { ref: 'F6248', qty: 11 },
    { ref: 'S6015', qty: 8 },
  ],
  rebate: 0,
  discountPct: 0,
  ...over,
});
test('size curve notation from the order pad: 6-8=1xt 10-16=2xt is ten garments', () => {
  const q = parseCurve('6-8 = 1xt  10-16 = 2xt');
  assert.deepEqual(q, { 6: 1, 8: 1, 10: 2, 12: 2, 14: 2, 16: 2 });
  assert.equal(
    Object.values(q).reduce((a, b) => a + b),
    10,
  );
  assert.equal(parseCurve('6-8=2xt 10-16=4xt')[16], 4);
  assert.equal(parseCurve('8-6=1'), null);
  assert.equal(parseCurve('talla 6'), null);
  assert.equal(curveFromText('6-8=1 10-16=2')['2'], 0);
});
test('articles carry code, reference and a price per list as read from the store screens', () => {
  const r = initialOperations().retail;
  assert.equal(r.stores.length, 3);
  assert.equal(findArticle(r, '23208').ref, 'F6248');
  assert.equal(findArticle(r, 'f6248').prices['Mayorista 1'], 40000);
  const j = findArticle(r, 'J6392');
  assert.deepEqual(
    [j.code, j.prices.Detal, j.prices['Mayorista 1'], j.prices['Mayorista 2']],
    ['023396', 85000, 49000, 54000],
  );
  assert.equal(findArticle(r, 'W6377').prices['Panty Jeans'], 43500);
});
test('a remission takes the list price, applies manual discounts and discounts the store stock', () => {
  let s = initialOperations();
  assert.equal(act(s, 'RETAIL_SALE', { sale: sale() }, 'adiela'), s, 'solo un local vende');
  assert.equal(act(s, 'RETAIL_SALE', { sale: sale() }, 'local-2265'), s, 'un local no vende a nombre de otro');
  assert.equal(
    operationsReducer(s, { role: 'store', kind: 'RETAIL_SALE', sale: sale() }),
    s,
    'sin usuario no hay venta',
  );
  assert.equal(act(s, 'RETAIL_SALE', { sale: sale({ list: 'Detal' }) }), s, 'F6248 no tiene precio Detal');
  assert.equal(act(s, 'RETAIL_SALE', { sale: sale({ seller: '' }) }), s);
  s = act(s, 'RETAIL_SALE', { sale: sale() });
  const doc = s.retail.remissions[0];
  assert.equal(doc.id, '2281-000001');
  assert.equal(doc.total, 11 * 40000 + 8 * 39000);
  assert.equal(storeStock(s.retail, '2281', 'F6248'), -11);
  assert.equal(
    act(s, 'RETAIL_SALE', { sale: sale({ discountPct: 10, rebate: 2000 }), authKey: '7777' }),
    s,
    'rebaja y porcentaje son opciones separadas',
  );
  const discounted = { sale: sale({ discountPct: 10, lines: [{ ref: 'X6194', qty: 1, curve: '6=1' }] }) };
  // Desde el 15 de diciembre las rebajas no piden la llave de Martha.
  s = act(s, 'RETAIL_SALE', discounted);
  const d = s.retail.remissions[1];
  assert.deepEqual([d.id, d.subtotal, d.discount, d.rebate, d.total], ['2281-000002', 25000, 2500, 0, 22500]);
  assert.equal(d.lines[0].curve, '6=1');
  const e = act(
    s,
    'RETAIL_SALE',
    { sale: sale({ storeId: '2265', rebate: 2000, lines: [{ ref: 'X6194', qty: 1 }] }), authKey: '7777' },
    'local-2265',
  ).retail.remissions[2];
  assert.deepEqual([e.rebate, e.total], [2000, 23000]);
  assert.equal(
    act(s, 'RETAIL_SALE', { sale: sale({ rebate: 99999999 }), authKey: '7777' }),
    s,
    'la rebaja no supera la venta',
  );
  s = act(s, 'RETAIL_SALE', { sale: sale({ storeId: 'visto' }) }, 'local-visto');
  assert.equal(s.retail.remissions[2].id, 'visto-000001');
  assert.deepEqual(saleTotals([{ qty: 2, price: 1000 }], 100, 50), {
    units: 2,
    subtotal: 2000,
    discount: 1000,
    rebate: 100,
    total: 900,
  });
});
test('store stock moves: entries, exits and transfers between stores never invent garments', () => {
  let s = initialOperations();
  const move = (m) => ({ type: 'Entrada', storeId: '2281', ref: 'F6248', qty: 20, ...m });
  assert.equal(act(s, 'RETAIL_MOVE', { move: move({ type: 'Salida', qty: 1 }) }), s);
  s = act(s, 'RETAIL_MOVE', { move: move() });
  assert.equal(act(s, 'RETAIL_MOVE', { move: move({ type: 'Traslado', toStoreId: '2281', qty: 5 }) }), s);
  assert.equal(act(s, 'RETAIL_MOVE', { move: move({ type: 'Traslado', toStoreId: '2265', qty: 21 }) }), s);
  s = act(s, 'RETAIL_MOVE', { move: move({ type: 'Traslado', toStoreId: '2265', qty: 5 }) });
  assert.deepEqual([storeStock(s.retail, '2281', 'F6248'), storeStock(s.retail, '2265', 'F6248')], [15, 5]);
  s = act(s, 'RETAIL_MOVE', { move: move({ type: 'Salida', qty: 15 }) });
  assert.equal(storeStock(s.retail, '2281', 'F6248'), 0);
});
test('only Martha or Adiela create articles and price lists; stores see prices but cannot change them', () => {
  let s = initialOperations();
  const article = {
    code: '30001',
    ref: 'o6197',
    name: 'CONJUNTO',
    cost: 21000,
    prices: { 'Mayorista 1': 45000, Detal: 0 },
  };
  for (const u of ['local-2281', 'bodega', 'produccion', 'contabilidad']) {
    assert.equal(act(s, 'RETAIL_ARTICLE', { article }, u), s, u);
    assert.equal(act(s, 'RETAIL_LIST', { name: 'Cliente Cali' }, u), s, u);
  }
  s = act(s, 'RETAIL_LIST', { name: 'Cliente Cali' }, 'martha');
  assert.equal(act(s, 'RETAIL_LIST', { name: 'cliente cali' }, 'adiela'), s);
  s = act(
    s,
    'RETAIL_ARTICLE',
    { article: { ...article, prices: { ...article.prices, 'Cliente Cali': 44000 } } },
    'adiela',
  );
  const a = findArticle(s.retail, '30001');
  assert.deepEqual([a.ref, a.cost, a.prices['Cliente Cali'], a.prices.Detal], ['O6197', 21000, 44000, undefined]);
  assert.equal(
    act(s, 'RETAIL_ARTICLE', { article: { code: '23208', ref: 'NUEVA', name: 'x', prices: {} } }, 'martha'),
    s,
    'código repetido',
  );
});
test('the three stores are Crazy Kids; the Excel references arrive without price until someone sets it', () => {
  let s = initialOperations();
  const r = s.retail;
  assert.deepEqual(
    r.stores.map((x) => x.id),
    ['2281', '2265', 'visto'],
  );
  assert.ok(r.stores.every((x) => x.name.startsWith('Crazy Kids')));
  assert.equal(r.articles.filter(sellable).length, 11);
  const g = findArticle(r, 'G6003');
  assert.deepEqual([g.name, sellable(g)], ['BRAGA PANTALON PALAZZO', false]);
  assert.equal(new Set(r.articles.map((x) => x.ref)).size, r.articles.length);
  assert.equal(new Set(r.articles.map((x) => x.code.toLowerCase())).size, r.articles.length);
  assert.equal(
    act(s, 'RETAIL_SALE', { sale: sale({ lines: [{ ref: 'G6003', qty: 1 }] }) }),
    s,
    'sin precio no se vende',
  );
  s = act(
    s,
    'RETAIL_ARTICLE',
    { article: { code: g.code, ref: g.ref, name: g.name, cost: 0, prices: { 'Mayorista 1': 52000 } } },
    'martha',
  );
  s = act(s, 'RETAIL_SALE', { sale: sale({ lines: [{ ref: 'G6003', qty: 1 }] }) });
  assert.equal(s.retail.remissions[0].total, 52000);
  assert.equal(users.filter((u) => u.role === 'store').length, 3);
});
test('customers are created once and reused; names and tax ids are not duplicated', () => {
  let s = initialOperations();
  const client = {
    name: 'Intermoda',
    legalName: 'Intermoda SAS',
    taxId: '900123',
    phone: '',
    city: 'Montería',
    address: '',
    list: 'Mayorista 2',
  };
  assert.equal(act(s, 'RETAIL_CLIENT', { client }, 'bodega'), s);
  assert.equal(act(s, 'RETAIL_CLIENT', { client: { ...client, list: 'No existe' } }), s);
  s = act(s, 'RETAIL_CLIENT', { client });
  assert.deepEqual([s.retail.clients[0].id, s.retail.clients[0].list], ['CL-1', 'Mayorista 2']);
  assert.equal(act(s, 'RETAIL_CLIENT', { client: { ...client, name: 'Otro' } }, 'adiela'), s, 'mismo NIT');
  assert.equal(act(s, 'RETAIL_CLIENT', { client: { ...client, taxId: '' } }, 'adiela'), s, 'mismo nombre');
  s = act(s, 'RETAIL_CLIENT', { client: { ...client, id: 'CL-1', city: 'Cali' } }, 'adiela');
  assert.deepEqual([s.retail.clients.length, s.retail.clients[0].city], [1, 'Cali']);
});
test('restock: the store asks, store admin approves, Bodega ships in lonas with reasons, the store counts on receipt', () => {
  let s = initialOperations();
  assert.equal(s.retail.base, 2);
  let needs = storeNeeds(s.retail, '2281');
  assert.equal(needs.length, 11);
  assert.ok(needs.every((l) => l.qty === 2));
  const ask = { storeId: '2281', requestedBy: 'Karen' };
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', ask, 'local-2265'), s);
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', ask, 'bodega'), s);
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', { storeId: '2281' }), s, 'sin quién pide no sale');
  s = act(s, 'RETAIL_RESTOCK_REQUEST', { ...ask, note: 'Para el fin de semana', urgent: true });
  const x = s.retail.restocks[0];
  assert.deepEqual(
    [x.id, x.status, x.lines.length, x.requestedBy, x.urgent],
    ['SUR-1', 'Por aprobar', 11, 'Karen', true],
  );
  assert.equal(storeNeeds(s.retail, '2281').length, 0, 'lo pedido no se vuelve a pedir');
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', ask), s);
  const sent = Object.fromEntries(x.lines.map((l) => [l.ref, 2]));
  sent.F6248 = 1;
  const ship = { id: 'SUR-1', sent, by: 'Luz', lonas: 2, missing: { F6248: 'Sin existencias en Bodega' } };
  assert.equal(act(s, 'RETAIL_RESTOCK_SHIP', ship, 'bodega'), s, 'sin aprobar Bodega no lo ve');
  assert.equal(act(s, 'RETAIL_RESTOCK_APPROVE', { id: 'SUR-1' }, 'local-2281'), s, 'el local no se aprueba a sí mismo');
  assert.equal(act(s, 'RETAIL_RESTOCK_APPROVE', { id: 'SUR-1' }, 'bodega'), s);
  for (const who of ['johana', 'erika', 'nana', 'adiela'])
    assert.notEqual(act(s, 'RETAIL_RESTOCK_APPROVE', { id: 'SUR-1' }, who), s, who);
  s = act(s, 'RETAIL_RESTOCK_APPROVE', { id: 'SUR-1' }, 'johana');
  assert.deepEqual([s.retail.restocks[0].status, s.retail.restocks[0].approvedBy], ['Pedido', 'Johana']);
  assert.equal(act(s, 'RETAIL_RESTOCK_SHIP', ship), s, 'solo Bodega despacha');
  assert.equal(
    act(s, 'RETAIL_RESTOCK_SHIP', { ...ship, sent: { ...sent, F6248: 3 } }, 'bodega'),
    s,
    'no más de lo pedido',
  );
  assert.equal(act(s, 'RETAIL_RESTOCK_SHIP', { ...ship, missing: {} }, 'bodega'), s, 'lo que falta lleva motivo');
  assert.equal(act(s, 'RETAIL_RESTOCK_SHIP', { ...ship, by: 'Ana' }, 'bodega'), s);
  assert.equal(act(s, 'RETAIL_RESTOCK_SHIP', { ...ship, lonas: 0 }, 'bodega'), s);
  assert.equal(act(s, 'RETAIL_RESTOCK_RECEIVE', { id: 'SUR-1' }), s, 'aún no despachado');
  const outs = (s.production.supplyOuts || []).length;
  s = act(s, 'RETAIL_RESTOCK_SHIP', ship, 'bodega');
  assert.equal(storeStock(s.retail, '2281', 'F6248'), 0, 'el saldo entra al recibir');
  const out = s.production.supplyOuts.at(-1);
  assert.equal(s.production.supplyOuts.length, outs + 1);
  assert.deepEqual([out.category, out.ref, out.qty, out.owner], ['VARIOS', 'LONAS', 2, 'Luz']);
  assert.equal(s.retail.restocks[0].lines.find((l) => l.ref === 'F6248').missing, 'Sin existencias en Bodega');
  assert.equal(act(s, 'RETAIL_RESTOCK_RECEIVE', { id: 'SUR-1' }, 'local-visto'), s);
  assert.equal(
    act(s, 'RETAIL_RESTOCK_RECEIVE', { id: 'SUR-1', by: 'Mariana', received: { S6015: 1 } }),
    s,
    'una diferencia lleva nota',
  );
  s = act(s, 'RETAIL_RESTOCK_RECEIVE', {
    id: 'SUR-1',
    by: 'Mariana',
    received: { S6015: 1 },
    note: 'Llegó una sola S6015',
  });
  assert.deepEqual(
    [
      storeStock(s.retail, '2281', 'F6248'),
      storeStock(s.retail, '2281', 'S6015'),
      s.retail.restocks[0].status,
      s.retail.restocks[0].receivedBy,
    ],
    [1, 1, 'Recibido', 'Mariana'],
  );
  assert.deepEqual(
    storeNeeds(s.retail, '2281').map((l) => [l.ref, l.qty]),
    [
      ['F6248', 1],
      ['S6015', 1],
    ],
  );
  s = act(s, 'RETAIL_SALE', { sale: sale({ lines: [{ ref: 'S6015', qty: 1 }] }) });
  assert.deepEqual(
    storeNeeds(s.retail, '2281').map((l) => [l.ref, l.qty]),
    [
      ['F6248', 1],
      ['S6015', 2],
    ],
  );
  assert.equal(storeNeeds(s.retail, 'visto').length, 11);
  // La guía es 2 por color y no es fija: el local ajusta cantidades, anota colores y, si quiere, las tallas.
  const v = { storeId: 'visto', requestedBy: 'Sofía' },
    lines = [{ ref: 'W6377', qty: 8, colors: 'azul, negro, gris, blanco', curve: '4-10=1 12-18=1' }];
  assert.equal(
    act(s, 'RETAIL_RESTOCK_REQUEST', { ...v, lines: [{ ref: 'G6003', qty: 2 }] }, 'local-visto'),
    s,
    'sin precio no se pide',
  );
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', { ...v, lines: [...lines, ...lines] }, 'local-visto'), s);
  assert.equal(act(s, 'RETAIL_RESTOCK_REQUEST', { ...v, lines: [{ ref: 'W6377', qty: 0 }] }, 'local-visto'), s);
  assert.equal(
    act(s, 'RETAIL_RESTOCK_REQUEST', { ...v, lines: [{ ...lines[0], curve: '4-16=2' }] }, 'local-visto'),
    s,
    'las tallas deben sumar la cantidad',
  );
  s = act(s, 'RETAIL_RESTOCK_REQUEST', { ...v, lines }, 'local-visto');
  assert.deepEqual(s.retail.restocks[1].lines, [
    {
      ref: 'W6377',
      name: 'BERMUDA JEAN NIÑA',
      qty: 8,
      colors: 'azul, negro, gris, blanco',
      curve: '4-10=1 12-18=1',
      sent: 0,
    },
  ]);
  assert.equal(act(s, 'RETAIL_RESTOCK_REJECT', { id: 'SUR-2', reason: '' }, 'erika'), s);
  s = act(s, 'RETAIL_RESTOCK_REJECT', { id: 'SUR-2', reason: 'Ya hay en el otro local' }, 'erika');
  assert.equal(s.retail.restocks[1].status, 'Devuelto');
  assert.equal(storeNeeds(s.retail, 'visto').length, 11, 'lo devuelto vuelve a quedar por pedir');
});
test('saved demos gain the retail area and move to version 2 without losing remissions', () => {
  let s = act(initialOperations(), 'RETAIL_SALE', { sale: sale() });
  const old = JSON.parse(JSON.stringify(s));
  delete old.retail;
  old.draft.client = 'Mi borrador';
  const next = normalizeOperations(old);
  assert.equal(next.retail.articles.filter(sellable).length, 11);
  assert.equal(next.draft.client, 'Mi borrador');
  assert.equal(normalizeOperations(next), next);
  const v1 = JSON.parse(JSON.stringify(s));
  v1.retail = {
    version: 1,
    stores: [
      { id: '2281', name: 'Local 2281' },
      { id: '2265', name: 'Local 2265' },
      { id: 'local-3', name: 'Local 3' },
    ],
    lists: [...s.retail.lists, 'Mi lista'],
    articles: s.retail.articles.filter(sellable),
    stock: { 'local-3': { F6248: 4 }, 2281: { F6248: -11 } },
    remissions: s.retail.remissions,
    moves: [
      {
        id: 'MOV-1',
        at: '2026-11-12T00:00:00Z',
        type: 'Traslado',
        storeId: '2281',
        toStoreId: 'local-3',
        ref: 'F6248',
        qty: 4,
        note: '',
      },
    ],
  };
  const up = normalizeOperations(v1).retail;
  assert.deepEqual(
    [
      up.version,
      up.stock.visto.F6248,
      up.moves[0].toStoreId,
      up.remissions.length,
      up.lists.includes('Mi lista'),
      up.stores[2].name,
    ],
    [2, 4, 'visto', 1, true, 'Crazy Kids · Visto'],
  );
  assert.ok(up.articles.length > 200);
  assert.deepEqual(up.clients, []);
});

test('prices round up to 1,000 pesos; the cost sheet adds every part and the margin, and Martha applies it to a list', () => {
  assert.equal(roundPrice(23437), 24000);
  assert.equal(roundPrice(24500), 25000, 'no hay precios de 500');
  assert.equal(roundPrice(23000), 23000);
  assert.equal(roundPrice(10000 * 1.3), 13000, 'sin error de decimales');
  const sheet = {
    parts: { confeccion: 6000, tintoreria: 2500, cordon: 300 },
    avg: 0.85,
    fabricPrice: 12000,
    margin: 40,
  };
  const { fabric, cost, price } = costOf(sheet);
  assert.equal(fabric, 10200, '0,85 m × 12.000');
  assert.equal(cost, 19000);
  assert.equal(price, 27000, '19.000 + 40 % = 26.600 → 27.000');
  let s = initialOperations();
  const ref = s.retail.articles[0].ref;
  assert.equal(
    act(s, 'RETAIL_COST_SHEET', { ref, sheet, apply: 'Mayorista 1' }, 'local-2281'),
    s,
    'el local no ve costos',
  );
  assert.equal(act(s, 'RETAIL_COST_SHEET', { ref, sheet: { ...sheet, margin: -5 } }, 'martha'), s);
  s = act(s, 'RETAIL_COST_SHEET', { ref, sheet }, 'martha');
  assert.equal(s.retail.costSheets[ref].margin, 40);
  assert.notEqual(findArticle(s.retail, ref).prices['Mayorista 1'], 27000, 'guardar no cambia precios');
  s = act(s, 'RETAIL_COST_SHEET', { ref, sheet, apply: 'Mayorista 1' }, 'martha');
  assert.equal(findArticle(s.retail, ref).prices['Mayorista 1'], 27000);
  assert.equal(findArticle(s.retail, ref).cost, 19000);
  // Costo de maquila: sin tela; se guarda aparte de la ficha de producción propia.
  const maq = {
    kind: 'maquila',
    parts: { maquila: 15000, etiquetas: 400, botones: 600 },
    avg: 0,
    fabricPrice: 0,
    margin: 50,
  };
  assert.deepEqual(costOf({ ...maq, avg: 2, fabricPrice: 9000 }), { fabric: 0, cost: 16000, price: 24000 });
  s = act(s, 'RETAIL_COST_SHEET', { ref, sheet: maq }, 'martha');
  assert.equal(s.retail.maquilaSheets[ref].parts.maquila, 15000);
  assert.equal(s.retail.costSheets[ref].kind, 'propia', 'la ficha propia sigue intacta');
});

test('las referencias nuevas del catálogo se cargan con precios de 1.000 en 1.000 y foto opcional', async () => {
  const { parseCatalogRows } = await import('../src/catalogRows.js');
  const rows = parseCatalogRows('Referencia\tNombre\nj6301\tJean niña\t44.500\t31800\nF7000;Falda;30000', [
    'Detal',
    'Mayorista 1',
  ]);
  assert.deepEqual(rows, [
    { ref: 'J6301', name: 'Jean niña', prices: { Detal: 45000, 'Mayorista 1': 32000 } },
    { ref: 'F7000', name: 'Falda', prices: { Detal: 30000 } },
  ]);
  let s = initialOperations();
  const photo = 'data:image/jpeg;base64,' + 'A'.repeat(100);
  s = act(
    s,
    'RETAIL_ARTICLE',
    { article: { ref: 'J6301', name: 'Jean niña', prices: rows[0].prices, photo } },
    'martha',
  );
  assert.equal(findArticle(s.retail, 'J6301').photo, photo);
  assert.equal(
    act(
      s,
      'RETAIL_ARTICLE',
      { article: { ref: 'J6302', name: 'X', prices: {}, photo: 'javascript:alert(1)' } },
      'martha',
    ),
    s,
    'solo fotos JPEG o WebP',
  );
});

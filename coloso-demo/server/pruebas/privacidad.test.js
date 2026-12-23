import test from 'node:test';
import assert from 'node:assert/strict';
import { nuevo, pedido } from './apoyo.js';
import { referenciaDe } from '../aplicacion/vista.js';
import { userById, users } from '../dominio/reglas.js';

// Se siembran cantidades de dinero irrepetibles y se buscan en todo lo que recibe cada área.
test('cada área recibe solo los datos que le corresponden', async (t) => {
  const s = await nuevo();
  t.after(() => s.db.cerrar());
  const { llave } = await s.cuentas.crearFaltantes();
  const { id } = await pedido(s, 'Tienda secreta');
  await s.hacer('adiela', 'PAYMENT', { id, amount: 10007, note: 'abono' });
  await s.hacer('adiela', 'AUTHORIZE', { id });
  // Costo y precio de un artículo, ficha de costo, ventas del mes.
  await s.hacer('martha', 'RETAIL_ARTICLE', {
    article: { ref: 'Z9', name: 'Prenda', cost: 20011, prices: { Detal: 30011 } },
  });
  await s.hacer('martha', 'RETAIL_COST_SHEET', {
    ref: 'Z9',
    sheet: { avg: 1, fabricPrice: 40009, margin: 10, parts: {} },
  });
  await s.hacer('martha', 'RETAIL_MONTH', { month: '2026-11', sales: 50021, cost: 60013 });
  // Venta de otro local.
  await s.hacer('local-2265', 'RETAIL_SALE', {
    sale: {
      storeId: '2265',
      list: 'Detal',
      seller: 'Karen',
      client: { name: 'Comprador reservado' },
      lines: [{ ref: 'Z9', qty: 1 }],
    },
  });
  // Tarifa, cuenta y pago de un satélite.
  const corte = { cutId: '31', assignmentId: '31-A1' },
    o = (await s.ver('bodega')).production.cuts.find((c) => c.id === '31').assignments[0].outputs[0];
  await s.hacer('yazmin', 'PROD_RATE', { ...corte, outputId: o.id, rate: 70001 });
  await s.hacer('bodega', 'PROD_RECEIVE', {
    ...corte,
    outputId: o.id,
    verified: true,
    good: o.quantities,
    repair: {},
    promotion: {},
  });
  const v = (await s.ver('martha')).production.providers.find((x) => x.id === 'sat-2');
  await s.hacer('yazmin', 'PROD_PROVIDER', { provider: { ...v, document: '900', rates: { F6161: 80021 } } });
  assert.ok((await s.hacer('yazmin', 'PROD_BILL', corte)).ok);
  assert.ok((await s.hacer('yazmin', 'PROD_PAY', { ...corte, part: 'total' })).ok);

  const total = String(70001 * 20);
  const recibe = async (u) => JSON.stringify(await s.ver(u)) + JSON.stringify(referenciaDe(s.referencia, userById(u)));
  const martha = await recibe('martha');
  for (const x of ['10007', '20011', '30011', '40009', '50021', '60013', '70001', '80021', total, '2600000'])
    assert.ok(martha.includes(x), `Martha ve ${x}`);

  const prohibido = {
    adiela: ['40009', '50021', '60013', '70001', '80021', total, '2600000'],
    produccion: [
      '10007',
      '20011',
      '30011',
      '40009',
      '50021',
      '60013',
      '70001',
      '80021',
      total,
      '2600000',
      '480000',
      'Tienda secreta',
      '"price":250',
    ],
    bodega: ['10007', '20011', '30011', '40009', '50021', '60013', '70001', '80021', total, '2600000', '25000'],
    'local-2281': [
      '10007',
      '20011',
      '40009',
      '50021',
      '70001',
      total,
      'Comprador reservado',
      'Tienda secreta',
      '2600000',
    ],
    johana: ['10007', '20011', '40009', '50021', '70001', total, 'Comprador reservado', 'Tienda secreta'],
    diseno: ['10007', '20011', '30011', '40009', '50021', '70001', total, 'Tienda secreta'],
  };
  for (const [u, lista] of Object.entries(prohibido)) {
    const texto = await recibe(u);
    for (const x of lista) assert.ok(!texto.includes(x), `${u} no debe recibir ${x}`);
  }
  for (const u of users) assert.ok(!(await recibe(u.id)).includes(llave));
  assert.ok((await recibe('local-2281')).includes('30011'), 'el local sí ve el precio de venta');
});

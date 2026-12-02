import test from 'node:test';
import assert from 'node:assert/strict';
import { initialOperations, normalizeOperations, operationsReducer } from '../src/operationsModel.js';
import {
  allSizes,
  pcurve,
  realData,
  finishingTasks,
  tasksFor,
  cutStations,
  cutLocations,
  supplyAvailable,
  preDone,
  finishingDone,
} from '../src/productionModel.js';
const act = (s, kind, args = {}, role = 'admin') => operationsReducer(s, { role, kind, ...args });
const cut = (s, id) => s.production.cuts.find((c) => c.id === id);
const route = { laser: false, bordado: true, estampado: true, tintoreria: false, termo: false };
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test('real 2026 data loads as written in the spreadsheets and keeps the practice examples', () => {
  const s = initialOperations(),
    p = s.production,
    real = p.cuts.filter((c) => c.source === 'excel');
  assert.equal(allSizes.length, 18);
  assert.equal(real.length, realData.cuts.length);
  assert.ok(real.length > 700);
  assert.equal(cut(s, '28').quantities['4'], 50);
  assert.equal(cut(s, '28').source, undefined);
  const c1 = cut(s, '26-1');
  assert.equal(c1.number, '1');
  assert.equal(c1.code, 'G6003');
  assert.equal(sum(c1.quantities), 418);
  assert.equal(c1.assignments[0].track.back, 415);
  assert.equal(p.providers.find((x) => x.id === c1.assignments[0].providerId).name, 'FABIAN MORA');
  const forro = cut(s, '26-2');
  assert.equal(forro.companion, true);
  assert.equal(forro.parent, '26-1');
  assert.equal(act(s, 'PROD_ASSIGN', { cutId: '26-2', providerId: 'sat-1', quantities: forro.quantities }), s);
  assert.equal(cut(s, '26-3').route.bordado, true);
  assert.equal(cut(s, '26-3').assignments[0].stage, 'Tintorería');
  assert.deepEqual(cutStations(cut(s, '26-3')), ['tintoreria']);
  assert.deepEqual(cutLocations(cut(s, '26-5')), ['En bodega']);
  assert.equal(JSON.stringify(normalizeOperations(JSON.parse(JSON.stringify(s)))), JSON.stringify(s));
});
test('saved version 1 production is upgraded without losing its cuts or duplicating real data', () => {
  const s = initialOperations(),
    old = {
      ...s,
      production: {
        version: 1,
        providers: s.production.providers.slice(0, 3),
        cuts: s.production.cuts
          .filter((c) => c.source !== 'excel')
          .map((c) => (c.id === '29' ? { ...c, stage: 'Corte' } : c)),
      },
    };
  const next = normalizeOperations(old);
  assert.equal(next.production.version, 2);
  assert.equal(cut(next, '29').stage, 'Corte');
  assert.equal(next.production.cuts.length, s.production.cuts.length);
  assert.equal(normalizeOperations(next), next);
});
test('stations before the satellite run in order, estampado needs its three steps, and assignment waits for them', () => {
  let s = initialOperations();
  const quantities = { ...pcurve(), '12-18M': 10, 6: 20, XS: 5 };
  s = act(s, 'PROD_CREATE', { cutId: '900', base: 'Jean prueba', code: 'J9000', origin: 'CK', quantities, route });
  assert.equal(
    act(s, 'PROD_CREATE', { cutId: '1', base: 'x', origin: 'CK', quantities }),
    s,
    'no reutiliza un número de corte real',
  );
  assert.equal(
    act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'start', owner: 'Ana' }),
    s,
    'aún en trazo',
  );
  s = act(act(s, 'PROD_ADVANCE', { cutId: '900' }), 'PROD_ADVANCE', { cutId: '900' });
  assert.deepEqual(cutStations(cut(s, '900')), ['bordado']);
  assert.equal(act(s, 'PROD_ASSIGN', { cutId: '900', providerId: 'sat-1', quantities }), s);
  assert.equal(
    act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'start', owner: 'Luis' }),
    s,
    'bordado va primero',
  );
  assert.equal(act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'start', owner: '' }), s);
  s = act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'start', owner: 'Ana' });
  assert.equal(
    act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'log', qty: 36, owner: 'Ana' }),
    s,
    'no supera el corte',
  );
  s = act(s, 'PROD_STATION', {
    cutId: '900',
    station: 'bordado',
    move: 'log',
    qty: 20,
    owner: 'Ana',
    stitches: 6257,
    note: 'tallas 6',
  });
  s = act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'detail', patch: { stitches: 6257 } });
  assert.equal(
    act(s, 'PROD_ROUTE', { cutId: '900', route: { ...route, bordado: false } }),
    s,
    'una estación iniciada no se quita',
  );
  s = act(s, 'PROD_STATION', { cutId: '900', station: 'bordado', move: 'finish' });
  assert.deepEqual(cutStations(cut(s, '900')), ['estampado']);
  s = act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'start', owner: 'Luis' });
  assert.equal(act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'finish' }), s);
  assert.equal(act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'step', step: 'lavado' }), s);
  for (const step of ['revelado', 'estampado', 'lavado'])
    s = act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'step', step });
  s = act(s, 'PROD_STATION', {
    cutId: '900',
    station: 'estampado',
    move: 'detail',
    patch: { inks: 3, crafts: 'Escarcha' },
  });
  s = act(s, 'PROD_STATION', { cutId: '900', station: 'estampado', move: 'finish' });
  const c = cut(s, '900');
  assert.equal(preDone(c), true);
  assert.equal(c.pre.estampado.inks, 3);
  assert.equal(c.pre.bordado.logs[0].stitches, 6257);
  assert.deepEqual(cutStations(c), ['asignar']);
  s = act(s, 'PROD_ASSIGN', { cutId: '900', providerId: 'sat-1', quantities });
  assert.equal(cut(s, '900').assignments[0].quantities['12-18M'], 10);
});
test('finishing: reception, floor, seven unordered tasks, then references and warehouse receipt in every size', () => {
  let s = initialOperations();
  const quantities = { ...pcurve(), '12-18M': 10, 6: 20 },
    args = { cutId: '901', assignmentId: '901-A1' };
  s = act(s, 'PROD_CREATE', {
    cutId: '901',
    base: 'Jean prueba',
    code: 'J9001',
    origin: 'CK',
    quantities,
    route: { ...route, bordado: false, estampado: false, tintoreria: null },
  });
  s = act(act(s, 'PROD_ADVANCE', { cutId: '901' }), 'PROD_ADVANCE', { cutId: '901' });
  s = act(s, 'PROD_ASSIGN', { cutId: '901', providerId: 'sat-1', quantities });
  assert.equal(act(s, 'PROD_ADVANCE', args), s, 'tintorería por definir bloquea el avance');
  s = act(s, 'PROD_ROUTE', { cutId: '901', route: { ...route, bordado: false, estampado: false, tintoreria: false } });
  s = act(s, 'PROD_TRACK', { ...args, patch: { remOut: '8700', back: 29, remIn: '19999' } });
  assert.equal(cut(s, '901').assignments[0].track.back, 29);
  assert.equal(act(s, 'PROD_TRACK', { ...args, patch: { hack: 1 } }), s);
  s = act(s, 'PROD_ADVANCE', args);
  assert.equal(cut(s, '901').assignments[0].stage, 'Fábrica', 'sin tintorería pasa directo a terminación');
  assert.equal(act(s, 'PROD_ADVANCE', args), s);
  assert.equal(act(s, 'PROD_FINISHING', { ...args, move: 'floor' }), s);
  s = act(s, 'PROD_FINISHING', { ...args, move: 'receive', qty: 29, place: 'Bodega 2' });
  assert.deepEqual(cutLocations(cut(s, '901')), ['Terminación · en espera']);
  assert.equal(
    act(s, 'PROD_FINISHING', { ...args, move: 'task', task: 'tache', status: 'Hecho', owner: 'Ana' }),
    s,
    'aún fuera del piso',
  );
  s = act(s, 'PROD_FINISHING', { ...args, move: 'floor' });
  assert.equal(finishingTasks.length, 7);
  assert.equal(
    finishingTasks.some(([k]) => k === 'enchapado'),
    false,
  );
  const tasks = tasksFor(cut(s, '901')).map(([k]) => k);
  assert.deepEqual(tasks, ['tache', 'presilla', 'boton', 'tiquete', 'embolsado', 'conteo']);
  assert.equal(
    act(s, 'PROD_FINISHING', { ...args, move: 'task', task: 'termo', status: 'Hecho', owner: 'Ana' }),
    s,
    'termo solo si el corte lo lleva',
  );
  for (const task of tasks.slice().reverse()) {
    assert.equal(finishingDone(cut(s, '901'), cut(s, '901').assignments[0]), false);
    s = act(s, 'PROD_FINISHING', { ...args, move: 'task', task, status: 'Hecho', owner: 'Ana', a: 'dato', b: '' });
  }
  s = act(s, 'PROD_ADVANCE', args);
  assert.equal(cut(s, '901').assignments[0].stage, 'Terminación');
  const out = { ref: 'J9001', color: 'Azul', finish: 'Liso', quantities };
  assert.equal(act(s, 'PROD_FINISH', { ...args, outputs: [out] }), s, 'sin tarifa no confirma');
  s = act(s, 'PROD_FINISH', { ...args, outputs: [{ ...out, rate: 6000 }] });
  assert.equal(cut(s, '901').assignments[0].outputs[0].rate, 6000);
  s = act(
    s,
    'PROD_RECEIVE',
    { ...args, outputId: '901-A1-1', verified: true, good: quantities, repair: pcurve(), promotion: pcurve() },
    'warehouse',
  );
  assert.equal(s.stock.J9001['12-18M'], 10);
  assert.equal(s.stock.J9001['6'], 20);
  assert.equal(s.colorStock.J9001.azul['12-18M'], 10);
  assert.deepEqual(cutStations(cut(s, '901')), ['bodega']);
});
test('supply exits discount the spreadsheet quantity and cannot exceed the balance', () => {
  let s = initialOperations();
  const cat = realData.supplies.find((c) => c.name === 'BOTON NIÑA'),
    item = cat.items.find((i) => i.r === '1');
  assert.equal(item.c, 377);
  const args = { category: 'BOTON NIÑA', ref: '1', destination: 'Corte 1 · G6003', owner: 'Fabián', cutId: '26-1' };
  assert.equal(act(s, 'PROD_SUPPLY_OUT', { ...args, qty: 378 }), s);
  assert.equal(act(s, 'PROD_SUPPLY_OUT', { ...args, qty: 10 }, 'warehouse'), s);
  s = act(s, 'PROD_SUPPLY_OUT', { ...args, qty: 300 });
  assert.equal(supplyAvailable(s.production, 'BOTON NIÑA', item), 77);
  assert.equal(s.production.supplyOuts[0].cutId, '26-1');
  assert.equal(act(s, 'PROD_SUPPLY_OUT', { ...args, qty: 78 }), s);
  const belt = realData.supplies.find((c) => c.bySize);
  assert.equal(
    act(s, 'PROD_SUPPLY_OUT', { ...args, category: belt.name, ref: belt.items[0].r, qty: 1 }),
    s,
    'las correas exigen talla',
  );
});
test('promotion is paid normally to the satellite; repairs still hold the bill; negotiation goes in payment notes', () => {
  let s = initialOperations();
  const id = { cutId: '31', assignmentId: '31-A1' },
    q = (n) => ({ 6: n, 8: n });
  s = act(s, 'PROD_PROVIDER', {
    provider: { ...s.production.providers.find((p) => p.id === 'sat-2'), document: 'DEMO' },
  });
  s = act(
    s,
    'PROD_RECEIVE',
    {
      ...id,
      outputId: '31-A1-1',
      verified: true,
      good: { 6: 8, 8: 9 },
      repair: { 6: 1, 8: 0 },
      promotion: { 6: 1, 8: 1 },
    },
    'warehouse',
  );
  assert.equal(act(s, 'PROD_BILL', id), s, 'corrección pendiente bloquea');
  s = act(s, 'PROD_REPAIR', { ...id, outputId: '31-A1-1', size: '6', quantity: 1 }, 'warehouse');
  s = act(s, 'PROD_BILL', { ...id, notes: 'Una prenda dañada: se negocia con el satélite.' });
  const bill = cut(s, '31').assignments[0].bill;
  assert.equal(bill.total, 20 * 3700);
  assert.match(bill.notes, /negocia/);
  assert.equal(s.stock.F6161['6'], 9, 'promoción sigue fuera del inventario');
});

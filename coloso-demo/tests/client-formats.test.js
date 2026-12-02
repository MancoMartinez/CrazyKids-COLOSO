import test from 'node:test';
import assert from 'node:assert/strict';
import { rowsFromText, parseStoreTable, parseTranscription, matchRef } from '../src/clientFormats.js';
import { initialOperations, draftFromDocument, draftErrors, sum } from '../src/operationsModel.js';
// Fragmentos de documentos reales de clientes (noviembre de 2026), tal como salen del PDF con columnas.
const navana =
  'FECHA: 02 de octub 2026\nPROVEEDOR: CRAZY KIDS\nCLIENTE: NAVANA\nMARCA                     REF     DESCRIPCION                                            BOSA        DUITAMA        SOACHA        TUNJA        PRECIO            TOTAL PEDIDO         TOTAL             COLORES\nCRAZY KIDS                J6389   JEANS NIÑA MOÑO                                               18             18            12           12   $        48.000                   60   $     2.880.000   GRIS OSC- GRIS CLARO - NEGRO\nCRAZY KIDS                J6199   JEANS NIÑALASO                                                18             12            12           12   $        48.000                   54   $     2.592.000   GRIS CLARO-ROSA-BEIGE\nCRAZY KIDS                J6143   JEANS NIÑA ESTRELLAS                                          18             12            12           12   $        47.000                   54   $     2.538.000   GRIS OSC- GRIS CLARO - NEGRO\nCRAZY KIDS                J6371   JEANS NIÑA LASO PERLAS                                        18             12            12           12   $        49.000                   54   $     2.646.000   AZUL CLARO- AZUL MEDIO\nCRAZY KIDS                J6364   JEANS NIÑA FLOR                                               18             12            12           12   $        50.000                   54   $     2.700.000   AZUL CLARO- AZUL MEDIO\nCRAZY KIDS                J6200   JEANS NIÑA ESTRELLAS BARDADA                                  18             12            12                $        50.000                   42   $     2.100.000   ROSA\nCRAZY KIDS                J6338   JEANS NIÑA BOTA CAMPANA                                       18             12            12                $        48.000                   42   $     2.016.000   AZUL OSC -MEDIO-CLARO\nCRAZY KIDS                J6482   JEANS NIÑA CORDON                                             18             12            12                $        48.000                   42   $     2.016.000   GRIS OSC- GRIS CLARO - NEGRO';
const programacion =
  '               FECHA DEL PEDIDO                               FECHA ENTREGA INICIAL                                               FECHA ENTREGA FINAL                            NUMERO DEL PEDIDO EN EL SISTEMA:\n    DIA         MES            AÑO                         DIA       MES        AÑO                                             DIA            MES             AÑO\n    03           08           2026                         03        08         2026                                            12              11             2026              FECHA DE INGRESO AL SISTEMA:\nCODIG\n  O   CATEGO   OCASIÓN                                 DESCRIPCION                      APARTADO                                               BERRIO   CARABOBO     PICHINCHA    AYACUCHO    B.AIRES                                                TOTAL   PRECIO CON IVA                    PRECIO VENTA\n                            REFERENCIA                                                                ENVIGADO   BELLO         ENVIGADO 2                                                                CUNDI    PEREIRA    CENTRAL        ITAGUI                            PRECIO SIN IVA                  PRECIO FINAL\nCOMP    RIA     DE USO                                                                                                                                                                                                                                                                           PUBLICO\n\n                          6242           JEANS NIÑA HUMO                                    12           0               18             12      18        0             0           0          12             0         12             24        0   108     $     48.000     $    40.336\n                          6115           JEANS NIÑA HUMO                                    12           0               18             12      18        0             0           0          12             0         12             24        0   108     $     46.000     $    38.655\n                          6182           JEANS NIÑA HUMO                                    12           0               18             12      18        0             0           0          12             0         12             24        0   108     $     47.000     $    39.496\n                          6298           JEANS NIÑA HUMO                                    12           0               18             12      18        0             0           0          0             12         12             18        0   102     $     48.000     $    40.336';
test('tabla por tiendas: one column per store, blank cells stay blank, prices and colors per row', () => {
  const d = parseStoreTable(rowsFromText(navana));
  assert.equal(d.client, 'NAVANA');
  assert.equal(d.date, '2026-10-02');
  assert.deepEqual(d.stores, ['BOSA', 'DUITAMA', 'SOACHA', 'TUNJA']);
  const j = d.rows.find((r) => r.ref === 'J6389');
  assert.deepEqual(j.qty, { BOSA: 18, DUITAMA: 18, SOACHA: 12, TUNJA: 12 });
  assert.equal(j.price, 48000);
  assert.equal(j.notes, 'GRIS OSC- GRIS CLARO - NEGRO');
  assert.deepEqual(
    d.rows.find((r) => r.ref === 'J6200').qty,
    { BOSA: 18, DUITAMA: 12, SOACHA: 12 },
    'la casilla vacía de Tunja no corre las demás',
  );
});
test('programación por tiendas: two-line store header, explicit zeros, initial and final delivery dates', () => {
  const d = parseStoreTable(rowsFromText(programacion));
  assert.equal(d.stores.length, 13);
  assert.equal(d.stores[3], 'ENVIGADO 2');
  assert.deepEqual([d.date, d.deliveryStart, d.deliveryDate], ['2026-08-03', '2026-08-03', '2026-11-12']);
  const r = d.rows[0];
  assert.equal(r.ref, '6242');
  assert.equal(r.units, 108);
  assert.equal(r.total, 108);
  assert.equal(r.qty.CENTRAL, 24);
  assert.equal(r.review, false);
});
test('Excel paste keeps empty cells; «8 A LA 16» limits the sizes; scanned sheets are transcribed per store', () => {
  const d = parseStoreTable(
    rowsFromText(
      'CLIENTE: Ejemplo\nREF\tDESCRIPCION\tA\tB\tPRECIO\tCOLORES\nX6311\tCAMISETA\t\t12\t25000\tPOCO ROJO 8 A LA 16',
    ),
  );
  assert.deepEqual(d.rows[0].qty, { B: 12 });
  assert.deepEqual([d.rows[0].from, d.rows[0].to], ['8', '16']);
  const t = parseTranscription('N6022 Bermuda | 2444444 | 4-16=3', ['Panty Jeans', 'El Universo']);
  assert.deepEqual(t.rows[0].qty, { 'Panty Jeans': 26, 'El Universo': 21 });
  assert.equal(parseTranscription('sin referencia | 1', ['A']).rows.length, 0);
  assert.deepEqual(matchRef('6311', ['X6311', 'S6226']), { ref: 'X6311', guessed: true });
  assert.deepEqual(matchRef('6311', ['X6311', 'J6311']), { ambiguous: ['X6311', 'J6311'] });
});
test('the document becomes one order with a store per column, leveled by available stock', () => {
  const s = initialOperations(),
    d = parseStoreTable(
      rowsFromText(
        'CLIENTE: Ejemplo\nREF\tDESCRIPCION\tA\tB\tPRECIO\tCOLORES\nX6311\tCAMISETA\t12\t8\t25000\tPOCO ROJO\nJ9999\tOTRA\t5\t5\t1\t',
      ),
    );
  const r = draftFromDocument(s, d, [
    { name: 'A', label: 'Bosa', city: 'Bogotá', address: 'Calle 1' },
    { name: 'B', label: 'Tunja', city: 'Tunja', address: 'Calle 2' },
  ]);
  assert.equal(r.draft.branches.length, 2);
  assert.deepEqual(
    r.draft.lines.map((l) => [l.branch, sum(l.quantities)]),
    [
      ['T1', 12],
      ['T2', 8],
    ],
  );
  assert.equal(r.unmatched[0].ref, 'J9999');
  assert.ok(r.draft.notes.includes('J9999'));
  assert.deepEqual(draftErrors({ ...r.draft, client: 'Ejemplo' }), []);
});

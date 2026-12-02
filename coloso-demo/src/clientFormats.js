// Pedidos que envían algunos clientes en su propio formato (23 de noviembre de 2026).
// COLOSO lee las columnas del documento y arma una orden de pedido con una tienda por columna.
// Formatos vistos: tabla por tiendas (PDF o Excel del cliente), programación con fechas de entrega inicial y final,
// y hojas escritas a mano y escaneadas, que no traen texto y se transcriben.
import { parseCurve } from './retailModel.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const clean = (v) =>
  String(v || '')
    .replace(/\s+/g, ' ')
    .trim();
const isRef = (t) => /^[A-Za-z]{0,2}\d{4,5}$/.test(t);
const isQty = (t) => /^\d{1,4}$/.test(t);
const money = (t) => {
  const n = Number(
    String(t)
      .replace(/[$\s.]/g, '')
      .replace(',', '.'),
  );
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
export const docSizes = ['2', '4', '6', '8', '10', '12', '14', '16'];

// Filas con celdas y posición horizontal. Sirve para texto pegado (con tabuladores o columnas alineadas) y para el PDF.
export function rowsFromText(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => {
      if (line.includes('\t'))
        return {
          cells: line
            .split('\t')
            .map((t, i) => ({ text: clean(t), x0: i * 100, x1: i * 100 + 90 }))
            .filter((c) => c.text),
          text: clean(line),
          grid: true,
        };
      if (/\S\s{2,}\S/.test(line))
        return {
          cells: [...line.matchAll(/\S+(?: \S+)*/g)].map((m) => ({
            text: m[0],
            x0: m.index,
            x1: m.index + m[0].length,
          })),
          text: clean(line),
          layout: true,
        };
      return {
        cells: [...line.matchAll(/\S+/g)].map((m) => ({ text: m[0], x0: m.index, x1: m.index + m[0].length })),
        text: clean(line),
        words: true,
      };
    })
    .filter((r) => r.cells.length);
}
// Texto de un PDF digital: agrupa los fragmentos por renglón según su altura en la página.
export function rowsFromPdfItems(items) {
  const lines = [];
  for (const it of items) {
    const s = clean(it.str);
    if (!s) continue;
    const y = it.transform[5],
      x = it.transform[4];
    let line = lines.find((l) => Math.abs(l.y - y) < 3);
    if (!line) lines.push((line = { y, cells: [] }));
    line.cells.push({ text: s, x0: x, x1: x + (it.width || s.length * 4) });
  }
  return lines
    .sort((a, b) => b.y - a.y)
    .map((l) => {
      const cells = l.cells.sort((a, b) => a.x0 - b.x0);
      return { cells, text: cells.map((c) => c.text).join(' '), layout: true };
    });
}

function readDate(text) {
  const m = text.match(/(\d{1,2})\s*(?:de\s+)?([a-záéíóú]{3,})\.?\s*(?:de\s+)?(\d{4})/i);
  if (m) {
    const k = MONTHS.findIndex((x) => m[2].toLowerCase().startsWith(x));
    if (k >= 0) return `${m[3]}-${String(k + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  const n = text.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  return n ? `${n[3]}-${n[2].padStart(2, '0')}-${n[1].padStart(2, '0')}` : '';
}
const iso = (d, m, y) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// Asigna cantidades a columnas de tienda conservando el orden: cada número va a una tienda a su derecha de la anterior.
function assign(nums, cols) {
  const c = (x) => x.c ?? (x.x0 + x.x1) / 2,
    n = nums.length,
    m = cols.length;
  if (!n) return [];
  if (n === m) return nums.map((_, i) => i);
  const cost = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity)),
    pick = Array.from({ length: n + 1 }, () => Array(m + 1).fill(-1));
  for (let j = 0; j <= m; j++) cost[0][j] = 0;
  for (let i = 1; i <= n; i++)
    for (let j = i; j <= m; j++) {
      const take = cost[i - 1][j - 1] + Math.abs(c(nums[i - 1]) - c(cols[j - 1])),
        skip = cost[i][j - 1];
      if (take <= skip) {
        cost[i][j] = take;
        pick[i][j] = 1;
      } else {
        cost[i][j] = skip;
        pick[i][j] = 0;
      }
    }
  const out = Array(n);
  let i = n,
    j = m;
  while (i > 0) {
    if (pick[i][j] === 1) {
      out[i - 1] = j - 1;
      i--;
      j--;
    } else j--;
  }
  return out;
}
const nearest = (cell, cols) =>
  cols.reduce(
    (best, col) =>
      Math.abs((cell.x0 + cell.x1) / 2 - (col.x0 + col.x1) / 2) <
      Math.abs((cell.x0 + cell.x1) / 2 - (best.x0 + best.x1) / 2)
        ? col
        : best,
    cols[0],
  );

// Tabla por tiendas: REF · DESCRIPCIÓN · una columna por tienda · PRECIO · TOTAL · COLORES u observaciones.
export function parseStoreTable(rows) {
  const warnings = [],
    all = rows.map((r) => r.text).join('\n');
  const hIndex = rows.findIndex(
    (r) =>
      r.cells.some((c) => /DESCRIPCI[OÓ]N/i.test(c.text)) &&
      rows.slice(rows.indexOf(r), rows.indexOf(r) + 3).some((x) => x.cells.some((c) => /PRECIO|TOTAL/i.test(c.text))),
  );
  if (hIndex < 0) return null;
  const header = [...rows[hIndex].cells];
  // Encabezados en dos o tres renglones (programación por tiendas): se suman los renglones siguientes sin números.
  for (const r of rows.slice(hIndex + 1, hIndex + 3)) {
    if (r.cells.some((c) => isQty(c.text) || isRef(c.text))) break;
    header.push(...r.cells);
  }
  let headCells = header;
  if (rows[hIndex].words) {
    // Texto sin columnas: cada palabra del encabezado es una columna.
    headCells = rows[hIndex].cells;
  }
  const desc = headCells.find((c) => /DESCRIPCI[OÓ]N/i.test(c.text)),
    stop = headCells
      .filter((c) => c.x0 > desc.x0 && /^(PRECIO|TOTAL|VALOR)/i.test(c.text))
      .sort((a, b) => a.x0 - b.x0)[0];
  if (!stop) return null;
  const stores = headCells
    .filter((c) => c.x0 > desc.x1 - 1 && c.x1 <= stop.x0 + 1 && !/^(PRECIO|TOTAL|VALOR|CANT)/i.test(c.text))
    .sort((a, b) => a.x0 - b.x0);
  if (!stores.length) return null;
  const refCol = headCells.find((c) => /^(REF|REFERENCIA|C[OÓ]DIGO|CODIG)/i.test(c.text)),
    noteCol = headCells.find((c) => /COLOR|OBSERV|NOTA/i.test(c.text) && c.x0 > stop.x0),
    priceCol = headCells.filter((c) => /PRECIO/i.test(c.text)).sort((a, b) => a.x0 - b.x0)[0],
    totalCol = headCells.find((c) => /^TOTAL/i.test(c.text) && c.x0 >= stop.x0);
  const names = stores.map((s) => clean(s.text));
  // Las cantidades pueden estar alineadas a la derecha o al centro: la posición de cada tienda se aprende de las filas completas.
  const learn = stores.map(() => []);
  for (const r of rows.slice(hIndex + 1)) {
    if (!r.layout && !r.grid) continue;
    const ref = r.cells.find((c) => isRef(c.text));
    if (!ref) continue;
    const z = r.cells.filter((c) => c !== ref && c.x0 >= stores[0].x0 - 8 && c.x1 <= stop.x0 - 1 && isQty(c.text));
    if (z.length === stores.length) z.forEach((c, j) => learn[j].push((c.x0 + c.x1) / 2));
  }
  const cols = stores.map((s, j) =>
    learn[j].length ? { ...s, c: learn[j].reduce((a, b) => a + b, 0) / learn[j].length } : s,
  );
  const out = [];
  for (const r of rows.slice(hIndex + 1)) {
    const refCell = r.cells.find((c) => isRef(c.text));
    if (!refCell) continue;
    let qty = {},
      price = null,
      notes = '',
      description = '',
      total = null,
      review = false;
    if (r.words) {
      // Sin columnas: referencia, descripción, cantidades en orden, $ precio, total, $ valor, colores.
      const t = r.cells.map((c) => c.text),
        i = t.indexOf(refCell.text);
      let k = i + 1;
      const d = [];
      while (k < t.length && !isQty(t[k]) && t[k] !== '$') d.push(t[k++]);
      description = d.join(' ');
      const nums = [];
      while (k < t.length && isQty(t[k])) nums.push(Number(t[k++]));
      if (t[k] === '$') {
        price = money(t[k + 1]);
        k += 2;
      }
      if (isQty(t[k] || '')) total = Number(t[k++]);
      if (t[k] === '$') k += 2;
      notes = t.slice(k).join(' ');
      if (total == null && nums.length > 1 && nums.at(-1) === nums.slice(0, -1).reduce((a, b) => a + b, 0))
        total = nums.pop();
      qty = nums;
    } else {
      // Una página sin encabezado puede venir corrida: se alinea con la columna del precio usando el signo $.
      const dollar = r.cells.find((c) => c.text === '$' || /^\$\s*\d/.test(c.text)),
        dx = dollar && priceCol && r.layout ? priceCol.x0 - dollar.x0 : 0;
      const at = (c) => ({ ...c, x0: c.x0 + dx, x1: c.x1 + dx, cell: c }),
        cells = r.cells.map(at);
      const zone = cells.filter(
        (c) => c.x0 >= stores[0].x0 - 8 && c.x1 <= stop.x0 - 1 && c.cell !== refCell && isQty(c.text),
      );
      const map = assign(zone, cols);
      zone.forEach((c, j) => {
        qty[names[map[j]]] = Number(c.text);
      });
      description = cells
        .filter(
          (c) =>
            c.cell !== refCell &&
            !isQty(c.text) &&
            c.x1 <= stores[0].x0 - 1 &&
            (!refCol || nearest(c, headCells) !== refCol) &&
            !/^CRAZY KIDS$/i.test(c.text),
        )
        .map((c) => c.text)
        .join(' ');
      const right = cells.filter((c) => c.x0 >= stop.x0 - 1);
      for (const c of right) {
        const col = nearest(c, headCells);
        if (col === priceCol && price == null && money(c.text) && c.text !== '$') price = money(c.text);
        else if (col === totalCol && isQty(c.text)) total = Number(c.text);
        else if (noteCol && col === noteCol) notes = clean(`${notes} ${c.text}`);
      }
      // Respaldo por orden de lectura: descripción entre la referencia y la primera cantidad; observaciones después del último valor en pesos.
      const seq = r.cells,
        ri = seq.indexOf(refCell);
      if (!description) {
        const d = [];
        for (const c of seq.slice(ri + 1)) {
          if (isQty(c.text) || c.text.startsWith('$')) break;
          d.push(c.text);
        }
        description = d.join(' ');
      }
      const lastMoney = seq.map((c) => /^\$?\s*\d{1,3}(\.\d{3})+$/.test(c.text)).lastIndexOf(true);
      if (!notes && lastMoney >= 0)
        notes = seq
          .slice(lastMoney + 1)
          .filter((c) => !/^[\d$.]+$/.test(c.text))
          .map((c) => c.text)
          .join(' ');
      if (!noteCol && !notes) {
        const tail = right.filter((c) => !/[\d$]/.test(c.text));
        notes = tail.map((c) => c.text).join(' ');
      }
    }
    const units = Object.values(qty).reduce((a, b) => a + b, 0);
    if (total != null && total !== units) review = true;
    const range = notes.match(/(\d{1,2})\s*A\s*LA\s*(\d{1,2})/i);
    out.push({
      ref: refCell.text.toUpperCase(),
      description: clean(description),
      qty,
      units,
      total,
      price,
      notes: clean(notes),
      from: range?.[1] || '',
      to: range?.[2] || '',
      review,
    });
  }
  if (!out.length) return null;
  let names2 = names;
  if (rows[hIndex].words) {
    // Sin columnas, la cantidad de tiendas es la que más se repite entre filas; los nombres solo se usan si coinciden.
    const counts = {};
    for (const r of out) counts[r.qty.length] = (counts[r.qty.length] || 0) + 1;
    const n = Number(Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]);
    if (n !== names.length) {
      names2 = Array.from({ length: n }, (_, i) => `Tienda ${i + 1}`);
      warnings.push(`No pude leer los nombres de las ${n} tiendas. Escríbelos antes de crear la orden.`);
    }
    for (const r of out) {
      const nums = r.qty;
      r.qty = {};
      nums.forEach((v, j) => {
        if (names2[j]) r.qty[names2[j]] = v;
      });
      r.review = r.review || nums.length !== n || (r.total != null && r.total !== r.units);
    }
  }
  // Fechas: «FECHA: 02 de octubre 2026» o la fila de día, mes y año bajo «FECHA DEL PEDIDO · ENTREGA INICIAL · ENTREGA FINAL».
  let date = '',
    deliveryStart = '',
    deliveryDate = '';
  const dates = rows.findIndex((r) => /FECHA DEL PEDIDO/i.test(r.text));
  if (dates >= 0) {
    const nums =
      rows
        .slice(dates + 1, dates + 4)
        .map((r) => r.text)
        .join(' ')
        .match(/\b\d{1,4}\b/g)
        ?.map(Number) || [];
    const k = nums.findIndex((n, i) => n <= 31 && nums[i + 1] <= 12 && nums[i + 2] > 2000);
    if (k >= 0 && nums.length >= k + 9) {
      date = iso(nums[k], nums[k + 1], nums[k + 2]);
      deliveryStart = iso(nums[k + 3], nums[k + 4], nums[k + 5]);
      deliveryDate = iso(nums[k + 6], nums[k + 7], nums[k + 8]);
    }
  }
  if (!date) {
    const f = rows.find((r) => /^FECHA\s*:/i.test(r.text));
    if (f) date = readDate(f.text);
  }
  const client = clean(rows.find((r) => /^CLIENTE\s*:/i.test(r.text))?.text.replace(/^CLIENTE\s*:/i, ''));
  const obs = clean(rows.find((r) => /^OBSERVACIONES\s*:/i.test(r.text))?.text.replace(/^OBSERVACIONES\s*:/i, ''));
  if (out.some((r) => r.review))
    warnings.push(
      'Hay filas donde las cantidades no cuadran con el total o faltan columnas. Revísalas antes de crear la orden.',
    );
  if (rows[hIndex].words)
    warnings.push(
      'El texto llegó sin columnas: las tiendas se leyeron en orden. Si una fila tiene casillas vacías, corrígela a mano o pega el texto desde Excel.',
    );
  const kind = deliveryDate ? 'Programación por tiendas con fechas de entrega' : 'Tabla por tiendas';
  return {
    kind,
    client,
    date,
    deliveryStart,
    deliveryDate,
    notes: obs,
    stores: names2,
    rows: out,
    warnings,
    signature: all.match(/SIG-[A-Z]+-[A-Z]+-\d+/)?.[0] || '',
  };
}

// Hoja escaneada: se transcribe una línea por referencia. «N6022 | 4-16=2 | 4-16=2» o «N6022 | 2444444 | 2444444».
// Con dígitos seguidos, cada dígito es una talla desde la talla inicial: 2444444 desde la 4 es 2 de la 4 y 4 de la 6 a la 16.
export function parseTranscription(text, stores, firstSize = '4') {
  const warnings = [],
    rows = [];
  for (const raw of String(text || '')
    .split('\n')
    .map(clean)
    .filter(Boolean)) {
    const parts = raw.split('|').map(clean),
      head = parts.shift().split(' '),
      ref = head.shift();
    if (!isRef(ref)) {
      warnings.push(`No encontré la referencia en «${raw}».`);
      continue;
    }
    const curves = {};
    let bad = false;
    parts.forEach((p, i) => {
      if (!p || !stores[i]) return;
      let q = null;
      if (/^\d{2,8}$/.test(p) && !p.includes('=')) {
        const start = docSizes.indexOf(firstSize);
        if (start >= 0 && start + p.length <= docSizes.length) {
          q = {};
          [...p].forEach((d, k) => {
            q[docSizes[start + k]] = Number(d);
          });
        }
      } else q = parseCurve(p, docSizes);
      if (!q) {
        bad = true;
        warnings.push(`Revisa las tallas de ${ref} en ${stores[i]}: «${p}».`);
      } else curves[stores[i]] = q;
    });
    if (parts.length > stores.length) warnings.push(`${ref} trae más columnas que tiendas.`);
    const qty = Object.fromEntries(
      Object.entries(curves).map(([s, q]) => [s, Object.values(q).reduce((a, b) => a + b, 0)]),
    );
    rows.push({
      ref: ref.toUpperCase(),
      description: head.join(' '),
      qty,
      curves,
      units: Object.values(qty).reduce((a, b) => a + b, 0),
      total: null,
      price: null,
      notes: '',
      from: '',
      to: '',
      review: bad,
    });
  }
  return {
    kind: 'Hoja escaneada transcrita',
    client: '',
    date: '',
    deliveryStart: '',
    deliveryDate: '',
    notes: '',
    stores,
    rows,
    warnings,
  };
}

// Busca la referencia del documento en el catálogo de Bodega. Una referencia solo con números (6242) se acepta si coincide con una sola.
export function matchRef(ref, refs) {
  const r = ref.toUpperCase();
  if (refs.includes(r)) return { ref: r };
  if (/^\d+$/.test(r)) {
    const hits = refs.filter((x) => x.replace(/^[A-Z]+/, '') === r);
    return hits.length === 1 ? { ref: hits[0], guessed: true } : hits.length > 1 ? { ambiguous: hits } : {};
  }
  return {};
}

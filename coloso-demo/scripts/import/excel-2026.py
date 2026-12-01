#!/usr/bin/env python3
"""Genera src/data/real2026.js a partir de los Excel de Crazy Kids.

Uso: python3 scripts/import/excel-2026.py <carpeta con los xlsx> [salida]
Lee CORTES 2026, SEGUIMIENTO 2026, REMISIONES 2026 e INSUMOS CRAZY 2026.
Copia los valores tal como están; no corrige nombres ni cantidades.
Las fotos de INSUMOS no se importan.
"""
import sys, os, re, json, datetime, warnings
import openpyxl
warnings.filterwarnings('ignore')
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'data', 'real2026.js')
SIZES = ['0-6M','6-12M','12-18M','18-24M','24-36M','2','4','6','8','10','12','14','16','18','XS','S','M','L']

def book(name): return openpyxl.load_workbook(os.path.join(SRC, name), read_only=True, data_only=True)
def empty(v): return v is None or (isinstance(v, str) and v.strip() in ('', '.', ',', '0')) or v == 0
def txt(v):
    if empty(v): return ''
    if isinstance(v, datetime.datetime): return v.strftime('%Y-%m-%d')
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return re.sub(r'\s+', ' ', str(v)).strip()
def num(v):
    if isinstance(v, bool) or empty(v): return 0
    if isinstance(v, (int, float)): return int(v) if float(v).is_integer() else round(float(v), 2)
    try: return int(str(v).strip())
    except ValueError: return 0
def day(v): return v.strftime('%Y-%m-%d') if isinstance(v, datetime.datetime) else ''
def put(d, k, v):
    if v not in ('', 0, None, {}): d[k] = v

# --- Cortes y seguimiento -------------------------------------------------
cutters = {}
for r in book('CORTES 2026.xlsx')['CORTES'].iter_rows(min_row=5, max_col=31, values_only=True):
    if r[1] is not None and not empty(r[29]): cutters[txt(r[1])] = txt(r[29])
cuts = []
for r in book('SEGUIMIENTO 2026.xlsx')['SEGUIMIENTO'].iter_rows(min_row=5, max_col=46, values_only=True):
    if r[1] is None or empty(r[2]): continue
    name = txt(r[2]); up = name.upper()
    kind = 'Forro' if 'FORRO' in up else 'Retazeado' if 'RETAZ' in up else 'Muestra' if 'MUESTRA' in up else 'Complemento' if 'COMPLEMENTO' in up else 'Principal'
    c = {'n': txt(r[1]), 'name': name, 'kind': kind}
    put(c, 'd', day(r[0])); put(c, 'base', txt(r[3])); put(c, 'code', txt(r[4]))
    c['q'] = {s: num(r[5 + i]) for i, s in enumerate(SIZES) if num(r[5 + i]) > 0}
    put(c, 'total', num(r[23]))
    for k, i in (('fabric', 24), ('unit', 26), ('layers', 28), ('sat', 29), ('remOut', 31), ('remIn', 33), ('cash', 35), ('estado', 36), ('tint', 37), ('tRemIn', 39), ('tRemOut', 41), ('obs', 43)): put(c, k, txt(r[i]))
    for k, i in (('used', 25), ('avg', 27), ('sent', 30), ('back', 32), ('short', 34), ('tQtyIn', 38), ('tQtyOut', 40), ('tShort', 42)): put(c, k, num(r[i]))
    put(c, 'cutter', cutters.get(c['n'], ''))
    if kind in ('Forro', 'Retazeado'):
        m = re.search(r'#\s*0*(\d+)', name)
        if m: c['parent'] = m.group(1)
    if kind != 'Forro':
        if 'BORDAD' in up: c['bordado'] = 1
        if 'LASER' in up: c['laser'] = 1
        if 'ESTAMP' in up: c['estampado'] = 1
    cuts.append(c)

# --- Satélites, tintorerías y tarifas -------------------------------------
ws = book('SEGUIMIENTO 2026.xlsx')['SATELITES']
rates, satellites, dyers, states = [], [], [], []
for r in ws.iter_rows(min_row=4, max_col=11, values_only=True):
    if not empty(r[1]) and not empty(r[2]) and num(r[3]) >= 50: rates.append([txt(r[1]), txt(r[2]), num(r[3])])
    for col, target in ((6, satellites), (8, dyers), (10, states)):
        if not empty(r[col]) and txt(r[col]) not in target and txt(r[col]) not in ('SATELITES','TINTORERIAS','ESTADO DEL CORTE'): target.append(txt(r[col]))
for name in sorted({c['sat'] for c in cuts if c.get('sat')} | {r[0] for r in rates}):
    if name not in satellites: satellites.append(name)

# --- Remisiones por pagar -------------------------------------------------
wb = book('REMISIONES 2026.xlsx')
suppliers = [[txt(r[0]), txt(r[1])] for r in wb['PROVEEDORES'].iter_rows(min_row=2, max_col=2, values_only=True) if not empty(r[0])]
bills = []
for r in wb['X PAGAR'].iter_rows(min_row=14, max_col=12, values_only=True):
    if empty(r[1]) or empty(r[2]): continue
    b = {}
    for k, i in (('date', 0), ('rem', 1), ('supplier', 2), ('kind', 3), ('status', 5), ('owner', 6), ('due', 7), ('detail', 8), ('entry', 9), ('paid', 10), ('proof', 11)): put(b, k, txt(r[i]))
    b['value'] = num(r[4]); bills.append(b)

# --- Insumos ---------------------------------------------------------------
wb = book('INSUMOS CRAZY 2026.xlsx')
categories, deliveries, kardex = [], [], []
for ws in wb.worksheets:
    title = re.sub(r'\s*-\s*OK$', '', ws.title.strip()).strip()
    rows = list(ws.iter_rows(values_only=True))
    if not rows: continue
    head = [txt(v).upper() for v in rows[0]]
    if ws.title.startswith('KARDEX'):
        for r in rows[1:]:
            r = list(r) + [None] * 8
            if all(empty(v) for v in r[1:7]): continue
            k = {}
            for key, i in (('item', 1), ('cut', 3), ('qty', 4), ('date', 5), ('owner', 6)): put(k, key, txt(r[i]))
            put(k, 'price', num(r[2])); kardex.append(k)
    elif ws.title.startswith('ENTREGAS'):
        for r in rows[1:]:
            r = list(r) + [None] * 8
            if empty(r[1]): continue
            d = {}
            for key, i in (('ref', 1), ('rem', 3), ('remDate', 4), ('date', 6), ('obs', 7)): put(d, key, txt(r[i]))
            put(d, 'price', num(r[2])); put(d, 'qty', num(r[5])); deliveries.append(d)
    elif 'REFERENCIA' in head:
        items, cols = {}, [i for i, h in enumerate(head) if h == 'REFERENCIA']
        current = {i: None for i in cols}
        for r in rows[1:]:
            r = list(r) + [None] * 4
            for i in cols:
                if not empty(r[i]): current[i] = txt(r[i]); items.setdefault(current[i], {})
                if current[i] and not empty(r[i + 1]) and num(r[i + 2]): items[current[i]][txt(r[i + 1])] = num(r[i + 2])
        categories.append({'name': title, 'bySize': 1, 'items': [{'r': k, 'sizes': v} for k, v in items.items()]})
    else:
        blocks = []
        for i, h in enumerate(head):
            if h != 'REF': continue
            cols = {}
            for j in range(i + 1, min(i + 4, len(head))):
                if head[j] in ('PRECIO', 'REM', 'CANT'): cols[head[j]] = j
                elif head[j] in ('FOTO', 'REF'): break
            blocks.append((i, cols))
        items = []
        for r in rows[1:]:
            for i, cols in blocks:
                if i >= len(r) or empty(r[i]): continue
                item = {'r': txt(r[i])}
                get = lambda k: r[cols[k]] if k in cols and cols[k] < len(r) else None
                put(item, 'p', num(get('PRECIO'))); put(item, 'm', txt(get('REM')))
                cant = get('CANT')
                if isinstance(cant, (int, float)) and not isinstance(cant, bool): item['c'] = num(cant)
                elif not empty(cant): item['t'] = txt(cant)
                if i > 0 and isinstance(r[i - 1], str) and r[i - 1].strip(): item['note'] = txt(r[i - 1])
                items.append(item)
        categories.append({'name': title, 'items': items})

data = {'source': 'Excel de Crazy Kids · CORTES, SEGUIMIENTO, REMISIONES e INSUMOS 2026', 'generated': datetime.date.today().isoformat(), 'sizes': SIZES,
        'cuts': cuts, 'satellites': satellites, 'dyers': dyers, 'states': states, 'rates': rates, 'suppliers': suppliers, 'bills': bills,
        'supplies': categories, 'deliveries': deliveries, 'kardex': kardex}
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('// Generado por scripts/import/excel-2026.py. No editar a mano: vuelve a ejecutar el script.\nexport default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({k: len(v) for k, v in data.items() if isinstance(v, list)}, 'items insumos', sum(len(c['items']) for c in categories), os.path.getsize(OUT), 'bytes')

"""Genera src/ui/logoPaths.js y src/ui/logoPuntos.js con el logo oficial de Crazy Kids, tal cual está en
«logo versiones.pdf» (página 2: símbolo Azul Enérgico y símbolo en degradado, con palabra negra).

Uso (necesita poppler-utils para pdftocairo, Python 3, Pillow, numpy y Playwright con Chrome):
    python scripts/logo-oficial.py "ruta/logo versiones.pdf"

No se redibuja nada: se copian los trazos, recortes y degradados que exporta pdftocairo, y solo se separan en
símbolo (con ®), palabra «crazy KIDS» y lema «BOYS & GIRLS» para poder elegir la versión del manual.
"""
import base64, json, re, subprocess, sys, tempfile, xml.etree.ElementTree as ET
from pathlib import Path

NS = '{http://www.w3.org/2000/svg}'
ET.register_namespace('', 'http://www.w3.org/2000/svg')
UI = Path(__file__).resolve().parent.parent / 'src' / 'ui'


def bbox_d(d):
    v = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?(?:e-?\d+)?', d)]
    xs, ys = v[0::2], v[1::2]
    return [min(xs), min(ys), max(xs), max(ys)]


class Page:
    def __init__(self, f):
        root = ET.parse(f).getroot()
        self.defs = {e.get('id'): e for e in root.iter() if e.get('id')}
        self.items = [(el, self.bbox(el)) for el in root if el.tag != NS + 'defs']

    def bbox(self, el):
        if el.tag == NS + 'path':
            return None if el.get('stroke') or el.get('fill') in (None, 'none') else bbox_d(el.get('d'))
        if el.tag == NS + 'g':
            inner = list(el)
            if inner and inner[0].tag == NS + 'g':
                return self.bbox(inner[0])
            cid = re.search(r'#([^)]+)', el.get('clip-path', '')).group(1)
            return bbox_d(self.defs[cid][0].get('d'))
        return None

    def pick(self, x0, y0, x1, y1):
        out = []
        for el, b in self.items:
            if b and b[2] - b[0] < 260 and b[3] - b[1] < 260:
                cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
                if x0 <= cx <= x1 and y0 <= cy <= y1:
                    out.append((el, b))
        return out

    def refs(self, el, acc):
        for e in el.iter():
            for a in ('clip-path', 'fill'):
                m = re.search(r'url\(#([^)]+)\)', e.get(a) or '')
                if m and m.group(1) not in acc:
                    acc[m.group(1)] = self.defs[m.group(1)]
                    self.refs(self.defs[m.group(1)], acc)
        return acc


def short(x):
    s = ET.tostring(x, encoding='unicode').replace(' xmlns="http://www.w3.org/2000/svg"', '')
    s = re.sub(r'rgb\(12\.5%, 11\.79\d*%, 12\.19\d*%\)', '#201e1f', s)
    s = re.sub(r'rgb\(22\.3\d*%, 22\.3\d*%, 100%\)', '#3939ff', s)
    s = re.sub(r'(\d+\.\d{3})\d+', r'\1', s)
    return s.replace(' fill-opacity="1"', '').replace(' stop-opacity="1"', '').replace(' fill-rule="nonzero"', '')


def split(sel, vertical):
    k = 1 if vertical else 0
    s = sorted(sel, key=lambda t: t[1][k])
    _, i = max((s[i + 1][1][k] - max(t[1][k + 2] for t in s[: i + 1]), i) for i in range(len(s) - 1))
    sym, word = s[: i + 1], s[i + 1:]
    hmax = max(t[1][3] - t[1][1] for t in word)
    ytag = min(t[1][1] for t in word if t[1][3] - t[1][1] < 0.75 * hmax)
    tag = [t for t in word if t[1][1] >= ytag - 0.01]
    return sym, [t for t in word if t not in tag], tag


def frag(page, sel):
    acc = {}
    for el, _ in sel:
        page.refs(el, acc)
    return ''.join(short(acc[k]) for k in acc), ''.join(short(el) for el, _ in sel)


bb = lambda s: [min(t[1][0] for t in s), min(t[1][1] for t in s), max(t[1][2] for t in s), max(t[1][3] for t in s)]
box = lambda b: [round(b[0], 3), round(b[1], 3), round(b[2] - b[0], 3), round(b[3] - b[1], 3)]

# Zonas de la página 2 (puntos PDF, y hacia abajo): versión azul y versión en degradado, sobre fondo claro.
ZONAS = {
    'vertical': (True, (60, 215, 145, 330), (60, 378, 145, 495)),
    'horizontal': (False, (215, 235, 360, 310), (215, 398, 360, 472)),
}


def main(pdf):
    tmp = Path(tempfile.mkdtemp())
    subprocess.run(['pdftocairo', '-svg', '-f', '2', '-l', '2', pdf, str(tmp / 'p2.svg')], check=True)
    page = Page(tmp / 'p2.svg')
    out = {}
    for lay, (vert, zona_azul, zona_degradado) in ZONAS.items():
        sym, word, tag = split(page.pick(*zona_azul), vert)
        gsym, _, _ = split(page.pick(*zona_degradado), vert)
        dx, dy = bb(sym)[0] - bb(gsym)[0], bb(sym)[1] - bb(gsym)[1]
        gdefs, gbody = frag(page, gsym)
        grad = f'<defs>{gdefs}</defs><g transform="translate({dx:.3f} {dy:.3f})">{gbody}</g>'
        grad = re.sub(r'url\(#([^)]+)\)', r'url(#{ID}\1)', re.sub(r'id="([^"]+)"', r'id="{ID}\1"', grad))
        out[lay] = {
            'box': box(bb(sym + word + tag)),
            'boxShort': box(bb(sym + word)),
            'boxSymbol': box(bb(sym)),
            'sym': frag(page, sym)[1].replace('#3939ff', '{S}'),
            'word': frag(page, word)[1].replace('#201e1f', '{W}'),
            'tag': frag(page, tag)[1].replace('#201e1f', '{W}'),
            'grad': grad,
        }
    (UI / 'logoPaths.js').write_text(
        '// Logo oficial de Crazy Kids, copiado tal cual de «logo versiones.pdf» (página 2, exportada con pdftocairo):\n'
        '// símbolo (con ®), palabra «crazy KIDS» y lema «BOYS & GIRLS», en vertical y horizontal. El degradado del símbolo\n'
        '// es el del archivo, con sus mismas paradas. No editar a mano: lo genera scripts/logo-oficial.py.\n'
        '// {S} color del símbolo, {W} color de la palabra, {ID} prefijo único para los degradados y recortes.\n'
        'export const LOGO = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
    print('logoPaths.js listo')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'logo versiones.pdf')

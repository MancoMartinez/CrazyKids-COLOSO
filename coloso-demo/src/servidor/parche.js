// Diferencias entre dos versiones del estado. El servidor las calcula y el navegador las aplica, para enviar solo lo
// que cambió. Formas de un parche (r = ruta):
//   { r, v }             valor nuevo completo
//   { r, quitar: true }  la clave ya no existe
//   { r, mas: [...] }    elementos agregados al final de una lista
//   { r, items, orden }  elementos de una lista con id que cambiaron; «orden» va si entró, salió o se movió alguno
const anidadas = ['production', 'retail'];
const igual = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const conId = (l) =>
  Array.isArray(l) && l.every((x) => typeof x?.id === 'string') && new Set(l.map((x) => x.id)).size === l.length;

function comparar(r, a, b) {
  if (igual(a, b)) return [];
  if (b === undefined) return [{ r, quitar: true }];
  if (Array.isArray(a) && Array.isArray(b) && a.length) {
    if (b.length > a.length && igual(a, b.slice(0, a.length))) return [{ r, mas: b.slice(a.length) }];
    if (conId(a) && conId(b)) {
      const antes = new Map(a.map((x) => [x.id, x])),
        items = b.filter((x) => !igual(antes.get(x.id), x)),
        mismoOrden = a.length === b.length && a.every((x, i) => x.id === b[i].id);
      return [{ r, items, ...(mismoOrden ? {} : { orden: b.map((x) => x.id) }) }];
    }
  }
  return [{ r, v: b }];
}

export function diferencias(a, b) {
  const claves = (x, y) => [...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])];
  return claves(a, b).flatMap((k) =>
    anidadas.includes(k) && a[k] && b[k]
      ? claves(a[k], b[k]).flatMap((h) => comparar([k, h], a[k][h], b[k][h]))
      : comparar([k], a[k], b[k]),
  );
}

function valor(actual, p) {
  if (p.mas) return [...(actual || []), ...p.mas];
  if (p.items) {
    const m = new Map([...(actual || []), ...p.items].map((x) => [x.id, x]));
    return (p.orden || actual.map((x) => x.id)).map((id) => m.get(id));
  }
  return p.v;
}
export function aplicar(estado, parches) {
  const n = { ...estado };
  for (const p of parches) {
    const [k, h] = p.r;
    let dueno = n,
      clave = k;
    if (h !== undefined) {
      dueno = n[k] = { ...n[k] };
      clave = h;
    }
    if (p.quitar) delete dueno[clave];
    else dueno[clave] = valor(dueno[clave], p);
  }
  return n;
}

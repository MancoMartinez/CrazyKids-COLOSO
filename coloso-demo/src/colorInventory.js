export const colorKey = (value) => (value || 'Por confirmar').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
export const lineKey = (line) => line.id || `${line.ref}:${colorKey(line.color)}`;
export function identifyLines(lines) {
  const used = new Set(lines.filter((l) => l.id).map((l) => l.id));
  let next = 1;
  return lines.map((l) => {
    if (l.id) return l;
    while (used.has(`line-${next}`)) next++;
    const id = `line-${next++}`;
    used.add(id);
    return { ...l, id };
  });
}
export function colorDelta(stock, ref, color, size, delta) {
  const key = colorKey(color);
  return {
    ...stock,
    [ref]: { ...stock?.[ref], [key]: { ...stock?.[ref]?.[key], [size]: (stock?.[ref]?.[key]?.[size] || 0) + delta } },
  };
}
export function addColorQuantities(stock, ref, color, quantities) {
  let next = stock;
  for (const [size, n] of Object.entries(quantities)) next = colorDelta(next, ref, color, size, n);
  return next;
}

// Lonas: Bodega despacha en lonas y cada lona sale del inventario de insumos (VARIOS · LONAS del Excel de insumos).
// La salida se registra igual que una salida de insumo de Producción, con destino y responsable.
export const lonaSupply = { category: 'VARIOS', ref: 'LONAS' };
// Personas que sacan la referencia en Bodega: la alistan, la empacan y la despachan (respuesta de Juan, 23 de noviembre de 2026).
export const warehousePeople = ['Luz', 'Paola', 'Byron'];
export function lonaOut(production, qty, destination, owner) {
  if (!production || !Number.isSafeInteger(qty) || qty < 1) return production;
  const outs = production.supplyOuts || [];
  return {
    ...production,
    supplyOuts: [
      ...outs,
      {
        id: `SAL-${outs.length + 1}`,
        at: new Date().toISOString(),
        category: lonaSupply.category,
        ref: lonaSupply.ref,
        qty,
        price: 0,
        destination,
        owner,
        note: 'Despacho de Bodega en lonas',
      },
    ],
  };
}
export const lonasUsed = (production) =>
  (production?.supplyOuts || [])
    .filter((o) => o.category === lonaSupply.category && o.ref === lonaSupply.ref)
    .reduce((n, o) => n + o.qty, 0);

// Lectura de las referencias nuevas del catálogo que se pegan en Artículos y precios (tablero, 15 dic).
import { roundPrice } from './retailModel.js';

// Cada línea: referencia, nombre y luego un precio por lista en el orden que elijan arriba. Acepta lo copiado de
// Excel o de Google Sheets (tabuladores) y también punto y coma.
export function parseCatalogRows(text, lists) {
  return String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.split(line.includes('\t') ? '\t' : ';').map((x) => x.trim()))
    .filter((cells) => cells.length >= 2 && cells[0] && !/^ref/i.test(cells[0]))
    .map(([ref, name, ...nums]) => {
      const prices = {};
      lists.forEach((l, i) => {
        const n = Number(
          String(nums[i] || '')
            .replace(/[$.\s]/g, '')
            .replace(',', '.'),
        );
        if (n > 0) prices[l] = roundPrice(n);
      });
      return { ref: ref.toUpperCase().slice(0, 40), name: (name || ref).slice(0, 200), prices };
    });
}

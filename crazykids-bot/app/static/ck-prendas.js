/* Siluetas de prenda para los placeholders del catálogo.
 *
 * Crazy Kids todavía no tiene fotografía de producto cargada. En vez de
 * mostrar un cuadro gris de "imagen no disponible", cada referencia se
 * dibuja con la silueta de su categoría: el mayorista entiende qué es sin
 * abrir la ficha, y cuando entren las fotos reales ocupan exactamente el
 * mismo espacio sin tocar el layout.
 *
 * viewBox 100×120 en todas para que la escala sea consistente.
 */
const CK_PRENDAS = {
  camiseta:
    '<path d="M31 17 L18 26 L9 45 L23 52 L27 43 L27 109 L73 109 L73 43 L77 52 L91 45 L82 26 L69 17 C66 28 34 28 31 17 Z"/>',
  camisa:
    '<path d="M31 17 L18 26 L9 45 L23 52 L27 43 L27 109 L73 109 L73 43 L77 52 L91 45 L82 26 L69 17 L50 30 Z"/><path d="M50 34 L50 106" stroke-width="2.5" fill="none" stroke="currentColor" stroke-dasharray="4 5"/>',
  pantalon:
    '<path d="M27 14 L73 14 L77 110 L58 110 L50 57 L42 110 L23 110 Z"/><path d="M27 26 L73 26" stroke-width="2.5" fill="none" stroke="currentColor"/>',
  jean:
    '<path d="M27 14 L73 14 L77 110 L58 110 L50 57 L42 110 L23 110 Z"/><path d="M27 26 L73 26" stroke-width="2.5" fill="none" stroke="currentColor"/><path d="M34 34 L34 46 M66 34 L66 46" stroke-width="2.5" fill="none" stroke="currentColor"/>',
  vestido:
    '<path d="M33 17 L20 25 L13 42 L26 48 L29 40 L16 110 L84 110 L71 40 L74 48 L87 42 L80 25 L67 17 C64 28 36 28 33 17 Z"/>',
  falda:
    '<path d="M31 26 L69 26 L84 100 L16 100 Z"/><path d="M31 36 L69 36" stroke-width="2.5" fill="none" stroke="currentColor"/>',
  body:
    '<path d="M31 17 L18 26 L10 44 L24 51 L28 42 L28 76 Q28 101 50 101 Q72 101 72 76 L72 42 L76 51 L90 44 L82 26 L69 17 C66 28 34 28 31 17 Z"/>',
  enterizo:
    '<path d="M31 17 L18 26 L10 44 L24 51 L28 42 L26 110 L45 110 L50 68 L55 110 L74 110 L72 42 L76 51 L90 44 L82 26 L69 17 C66 28 34 28 31 17 Z"/>',
  conjunto:
    '<path d="M33 12 L23 19 L16 33 L27 38 L30 31 L30 62 L70 62 L70 31 L73 38 L84 33 L77 19 L67 12 C64 21 36 21 33 12 Z"/><path d="M31 72 L69 72 L72 110 L57 110 L50 88 L43 110 L28 110 Z"/>',
  chaqueta:
    '<path d="M31 17 L18 26 L9 45 L23 52 L27 43 L27 109 L73 109 L73 43 L77 52 L91 45 L82 26 L69 17 L50 26 Z"/><path d="M50 28 L50 109" stroke-width="3" fill="none" stroke="currentColor"/><circle cx="50" cy="44" r="2.5" fill="var(--surface)"/><circle cx="50" cy="62" r="2.5" fill="var(--surface)"/><circle cx="50" cy="80" r="2.5" fill="var(--surface)"/>',
  buzo:
    '<path d="M31 22 L18 30 L9 49 L23 56 L27 47 L27 109 L73 109 L73 47 L77 56 L91 49 L82 30 L69 22 Z"/><path d="M35 22 Q50 6 65 22" stroke-width="3" fill="none" stroke="currentColor"/>',
  short:
    '<path d="M27 22 L73 22 L76 80 L57 80 L50 50 L43 80 L24 80 Z"/><path d="M27 32 L73 32" stroke-width="2.5" fill="none" stroke="currentColor"/>',
  pijama:
    '<path d="M33 12 L23 19 L16 33 L27 38 L30 31 L30 60 L70 60 L70 31 L73 38 L84 33 L77 19 L67 12 C64 21 36 21 33 12 Z"/><path d="M30 70 L70 70 L73 110 L57 110 L50 84 L43 110 L27 110 Z"/><circle cx="43" cy="34" r="2" /><circle cx="57" cy="44" r="2" /><circle cx="43" cy="50" r="2" />',
  accesorio:
    '<path d="M50 16 Q22 16 22 46 Q22 74 50 104 Q78 74 78 46 Q78 16 50 16 Z"/>',
};

const CK_PRENDA_FALLBACK = CK_PRENDAS.camiseta;

/** Devuelve el `<svg>` completo de la silueta para una categoría. */
function ckPrendaSVG(categoria) {
  const key = String(categoria || '').toLowerCase().trim();
  const body = CK_PRENDAS[key] || CK_PRENDA_FALLBACK;
  return `<svg viewBox="0 0 100 120" fill="currentColor" aria-hidden="true">${body}</svg>`;
}

/** Bloque placeholder completo: silueta + chip de referencia. */
function ckPlaceholder(categoria, referencia, extra) {
  return `<div class="ck-ph">
    ${ckPrendaSVG(categoria)}
    ${referencia ? `<span class="ck-ph-ref">${referencia}</span>` : ''}
    ${extra || ''}
  </div>`;
}

if (typeof window !== 'undefined') {
  window.ckPrendaSVG = ckPrendaSVG;
  window.ckPlaceholder = ckPlaceholder;
  window.CK_PRENDAS = CK_PRENDAS;
}

// Estallido de rayos del sistema gráfico de Crazy Kids (manual 2025, texturas con el símbolo): rayos rectos de punta
// cuadrada alrededor de un centro vacío. `rings` define los anillos como [inicio, fin] en fracción del radio; dos
// anillos con los mismos ángulos dan el estallido doble de las composiciones de bloques de color.
import React from 'react';

export function rayosPath({ n = 16, rings = [[0.42, 1]], width = 0.11 }) {
  const d = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2,
      cx = Math.cos(a),
      cy = Math.sin(a),
      px = -cy,
      py = cx;
    for (const [r0, r1] of rings) {
      // el ancho crece un poco hacia afuera, como en el manual
      const w0 = (width * 100 * (0.75 + r0 * 0.25)) / 2,
        w1 = (width * 100 * (0.75 + r1 * 0.25)) / 2,
        a0 = r0 * 100,
        a1 = r1 * 100;
      const pt = (r, w, s) => `${(cx * r + px * w * s).toFixed(2)} ${(cy * r + py * w * s).toFixed(2)}`;
      d.push(`M${pt(a0, w0, 1)}L${pt(a1, w1, 1)}L${pt(a1, w1, -1)}L${pt(a0, w0, -1)}Z`);
    }
  }
  return d.join('');
}

export default function Rayos({ n = 16, rings, width, color = 'currentColor', className = '', style, title }) {
  return (
    <svg
      className={`rayos ${className}`}
      viewBox="-100 -100 200 200"
      style={style}
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      aria-label={title}
    >
      <path d={rayosPath({ n, rings, width })} fill={color} />
    </svg>
  );
}

// La misma figura como imagen CSS (máscara), para pintarla con un color de variable: background: var(--area).
export function rayosMask(opts = {}) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='-100 -100 200 200'><path d='${rayosPath(opts)}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

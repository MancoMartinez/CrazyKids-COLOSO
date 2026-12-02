// El logo de marca dibujado con su geometría medida (src/original/data/marca.js): quince rayos, la cabeza y el
// degradado vertical azul, violeta y rosa. Es vector: sirve igual de 24 px en el encabezado que de fondo a 900 px.
import React, { useId } from 'react';
import { RAYOS, R_CABEZA, anchoDe, Y_MIN, Y_RANGO } from '../original/data/marca.js';

// Paradas del degradado medido, de la corona (arriba, azul) a los pies (abajo, rosa).
const STOPS = [
  [0, '#3939ff'],
  [0.17, '#3939ff'],
  [0.4, '#6547ef'],
  [0.52, '#8b54e2'],
  [0.7, '#c868ce'],
  [0.88, '#f377c0'],
  [1, '#fb79be'],
];
const r0 = R_CABEZA + 0.025;
const RAYS = RAYOS.map(([deg, largo]) => {
  const th = (deg * Math.PI) / 180,
    dx = Math.cos(th),
    dy = Math.sin(th),
    px = -dy,
    py = dx;
  const base = anchoDe([deg, largo]) / 2,
    tip = base * 0.14;
  return [
    [dx * r0 + px * base, dy * r0 + py * base],
    [dx * largo + px * tip, dy * largo + py * tip],
    [dx * largo - px * tip, dy * largo - py * tip],
    [dx * r0 - px * base, dy * r0 - py * base],
  ]
    .map(([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`)
    .join(' ');
});

export default function BrandMark({ size = 32, tone = 'color', className = '', title }) {
  const id = 'bm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const paint = tone === 'color' ? `url(#${id})` : 'currentColor';
  return (
    <svg
      className={`brand-mark ${className}`}
      width={size}
      height={size}
      viewBox="-1.12 -1.12 2.24 2.24"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {tone === 'color' && (
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={-(Y_MIN + Y_RANGO)} x2="0" y2={-Y_MIN}>
            {STOPS.map(([o, c]) => (
              <stop key={o} offset={o} stopColor={c} />
            ))}
          </linearGradient>
        </defs>
      )}
      <g fill={paint} stroke={paint} strokeWidth="0.02" strokeLinejoin="round">
        {RAYS.map((pts, i) => (
          <polygon key={i} className="brand-ray" style={{ '--i': i }} points={pts} />
        ))}
        <circle className="brand-head" cx="0" cy="0" r={R_CABEZA} />
      </g>
    </svg>
  );
}

// El logo grande de la entrada: se inclina en 3D siguiendo el puntero y una luz recorre su superficie.
export function BrandStage({ size = 280 }) {
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty('--rx', `${(-y * 18).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--ry', `${(x * 22).toFixed(2)}deg`);
    e.currentTarget.style.setProperty('--lx', `${((x + 0.5) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--ly', `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const leave = (e) => ['--rx', '--ry', '--lx', '--ly'].forEach((k) => e.currentTarget.style.removeProperty(k));
  return (
    <div className="brand-stage" onPointerMove={move} onPointerLeave={leave} aria-hidden="true">
      <div className="brand-stage-tilt">
        <BrandMark size={size} className="brand-stage-shadow" tone="mono" />
        <BrandMark size={size} className="brand-stage-mark" />
        <span className="brand-stage-light" />
      </div>
    </div>
  );
}

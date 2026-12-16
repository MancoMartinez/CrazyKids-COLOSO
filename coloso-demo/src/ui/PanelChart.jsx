// Gráfica del panel de Martha: barras, línea o área, con una o dos series (base y simulada) y detalle al pasar el
// mouse o el dedo. Se dibuja al tamaño real del contenedor.
import React, { useEffect, useRef, useState } from 'react';

const compact = (n) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 1 })} mil M`;
  if (a >= 1e6) return `${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
  if (a >= 1e3) return `${Math.round(n / 1e3).toLocaleString('es-CO')} mil`;
  return n.toLocaleString('es-CO');
};

export default function PanelChart({
  labels,
  series,
  type = 'bar',
  format = compact,
  height = 280,
  marks = [],
  zero = true,
}) {
  const box = useRef(null),
    [w, setW] = useState(600),
    [hover, setHover] = useState(null);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const pad = { l: 64, r: 12, t: 14, b: 34 },
    iw = w - pad.l - pad.r,
    ih = height - pad.t - pad.b;
  const all = series.flatMap((s) => s.values);
  let lo = Math.min(zero ? 0 : Infinity, ...all),
    hi = Math.max(zero ? 0 : -Infinity, ...all, 1);
  if (lo === hi) hi = lo + 1;
  const n = labels.length,
    step = iw / n,
    y = (v) => pad.t + ih - ((v - lo) / (hi - lo)) * ih,
    xc = (i) => pad.l + step * i + step / 2;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
  const narrow = w < 520;
  const bw = Math.max(4, (step * 0.72) / series.length);
  const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${xc(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  return (
    <div className="pc" ref={box} style={{ height }}>
      <svg width={w} height={height} role="img" aria-label={series.map((s) => s.label).join(' y ')}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} className={t === 0 ? 'pc-zero' : 'pc-grid'} />
            <text x={pad.l - 8} y={y(t) + 4} className="pc-tick" textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          !narrow || i % 2 === 0 ? (
            <text key={l} x={xc(i)} y={height - 12} className="pc-tick" textAnchor="middle">
              {l}
            </text>
          ) : null,
        )}
        {series.map((s, si) =>
          type === 'bar' ? (
            <g key={s.key}>
              {s.values.map((v, i) => (
                <rect
                  key={i}
                  x={xc(i) - (bw * series.length) / 2 + bw * si}
                  y={Math.min(y(v), y(0))}
                  width={bw - 2}
                  height={Math.max(1, Math.abs(y(v) - y(0)))}
                  rx={3}
                  fill={s.color}
                  opacity={marks[i] === 'estimado' && !s.solid ? 0.55 : 1}
                  className={hover === i ? 'pc-on' : ''}
                />
              ))}
            </g>
          ) : (
            <g key={s.key}>
              {type === 'area' && (
                <path
                  d={`${path(s.values)}L${xc(n - 1)},${y(Math.max(lo, 0))}L${xc(0)},${y(Math.max(lo, 0))}Z`}
                  fill={s.color}
                  opacity={0.16}
                />
              )}
              <path
                d={path(s.values)}
                fill="none"
                stroke={s.color}
                strokeWidth={3}
                strokeDasharray={s.dashed ? '7 6' : undefined}
              />
              {s.values.map((v, i) => (
                <circle key={i} cx={xc(i)} cy={y(v)} r={hover === i ? 6 : 3.5} fill={s.color} />
              ))}
            </g>
          ),
        )}
        {labels.map((l, i) => (
          <rect
            key={l}
            x={pad.l + step * i}
            y={pad.t}
            width={step}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onTouchStart={() => setHover(i)}
          />
        ))}
      </svg>
      {hover != null && (
        <div className="pc-tip" style={{ left: Math.min(w - 190, Math.max(0, xc(hover) - 90)) }}>
          <b>
            {labels[hover]}
            {marks[hover] ? ` · ${marks[hover]}` : ''}
          </b>
          {series.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}: {format(s.values[hover])}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
export { compact };

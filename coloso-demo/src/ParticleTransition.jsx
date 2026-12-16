import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { puntosLogo, hexColor } from './ui/logoPuntos.js';

// El símbolo oficial de Crazy Kids, hecho de puntos con sus colores, respira y se abre al cambiar de pantalla.
// Los puntos salen de ui/logoPuntos.js, que se muestreó del logo oficial.
export default function ParticleTransition({ stamp, demo, light }) {
  const ref = useRef(null),
    reduced = useReducedMotion();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    const count = w < 700 ? 750 : 1400,
      { pos: points, col } = puntosLogo(count),
      scale = Math.min(w, h) * 0.16;
    let seed = 73,
      frame,
      start;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const dots = Array.from({ length: count }, (_, i) => {
      const x = points[i * 3],
        y = -points[i * 3 + 1];
      return {
        x: x * scale,
        y: y * scale,
        angle: Math.atan2(y, x) + (random() - 0.5) * 0.6,
        distance: Math.hypot(w, h) * (0.08 + random() * 0.24),
        spin: (random() - 0.5) * 0.25,
        size: 0.7 + random() * 1.5,
        phase: random() * 6.28,
        color: hexColor(col, i),
      };
    });
    const duration = demo ? 2100 : 2400;
    const smooth = (x) => {
      const v = Math.max(0, Math.min(1, x));
      return v * v * (3 - 2 * v);
    };
    const draw = (now) => {
      start ??= now;
      const t = (now - start) / duration,
        burst = Math.max(0, Math.min(1, (t - 0.12) / 0.88)),
        travel = smooth(burst);
      ctx.clearRect(0, 0, w, h);
      canvas.dataset.phase = t < 0.23 ? 'logo' : t < 0.9 ? 'burst' : 'fade';
      canvas.style.filter = `blur(${1.4 + travel * 3}px)`;
      for (const p of dots) {
        const angle = p.angle + travel * p.spin,
          x = w / 2 + p.x * (1 + travel * 0.3) + Math.cos(angle) * p.distance * travel,
          y = h * 0.44 + p.y * (1 + travel * 0.3) + Math.sin(angle) * p.distance * travel;
        ctx.globalAlpha = (light ? 0.34 : 0.44) * smooth(t / 0.24) * (1 - smooth((t - 0.25) / 0.75));
        ctx.fillStyle = p.color;
        const r = p.size * (1 + 0.5 * Math.sin(burst * Math.PI));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t < 1 && !document.hidden) frame = requestAnimationFrame(draw);
      else {
        ctx.clearRect(0, 0, w, h);
        canvas.dataset.phase = 'idle';
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, w, h);
    };
  }, [stamp, demo, light, reduced]);
  return reduced ? null : <canvas ref={ref} className="particle-transition" aria-hidden="true" />;
}

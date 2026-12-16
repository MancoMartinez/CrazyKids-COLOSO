// Símbolo de la entrada: el símbolo oficial plano (sin deformar ni rotar) sobre la composición de bloques de color.
// Aparece con un rebote, flota, y las capas siguen al puntero a distinta velocidad (los bloques poco, el símbolo
// más), así se siente profundidad sin 3D. Al tocarlo late y la mesa se sacude.
// Con movimiento reducido queda quieto.
import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import CrazyLogo from './CrazyLogo.jsx';

export default function SimboloEntrada({ height = 240 }) {
  const ref = useRef(null),
    still = useReducedMotion(),
    [late, setLate] = useState(0);
  useEffect(() => {
    const art = ref.current?.closest('.access-art');
    if (!art || still) return;
    let raf = 0,
      tx = 0,
      ty = 0,
      x = 0,
      y = 0;
    const move = (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    };
    const step = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      art.style.setProperty('--px', x.toFixed(3));
      art.style.setProperty('--py', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', move);
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, [still]);
  useEffect(() => {
    if (!late) return;
    const art = ref.current?.closest('.access-art');
    art?.classList.add('late');
    const t = setTimeout(() => art?.classList.remove('late'), 900);
    return () => clearTimeout(t);
  }, [late]);
  return (
    <div
      ref={ref}
      className="simbolo-entrada"
      aria-hidden="true"
      onClick={() => {
        setLate((n) => n + 1);
        dispatchEvent(new CustomEvent('taller:sacudir'));
      }}
    >
      <span key={late} className={`simbolo-entrada-pieza${late ? ' late' : ''}`}>
        <CrazyLogo variant="symbol" tone="gradient" height={height} title="" />
      </span>
    </div>
  );
}

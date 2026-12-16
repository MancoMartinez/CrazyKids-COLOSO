// Pantalla de carga de la primera visita de la sesión: bloques de color de la marca entran por los lados, aparece el
// símbolo oficial y después COLOSO. Dura menos de dos segundos, se salta con un clic y no aparece
// con movimiento reducido.
import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import CrazyLogo from './CrazyLogo.jsx';

const KEY = 'coloso-carga-vista';
function seen() {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
}

export default function TallerLoader() {
  const still = useReducedMotion();
  const [phase, setPhase] = useState(() => (still || seen() ? 'off' : 'in'));
  useEffect(() => {
    if (phase !== 'in') return;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      /* sin almacenamiento: se muestra igual */
    }
    const a = setTimeout(() => setPhase('out'), 1700),
      b = setTimeout(() => setPhase('off'), 2300);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [phase]);
  if (phase === 'off') return null;
  return (
    <div className={`taller-loader ${phase}`} onClick={() => setPhase('off')} aria-hidden="true">
      <span className="carga-bloque carga-b1" />
      <span className="carga-bloque carga-b2" />
      <span className="carga-bloque carga-b3" />
      <span className="carga-bloque carga-b4" />
      <div className="taller-loader-mark">
        <CrazyLogo variant="symbol" tone="gradient" height={112} />
      </div>
      <strong>
        {'COLOSO'.split('').map((ch, i) => (
          <span key={i} style={{ '--i': i }}>
            {ch}
          </span>
        ))}
      </strong>
      <small>Del corte al despacho</small>
    </div>
  );
}

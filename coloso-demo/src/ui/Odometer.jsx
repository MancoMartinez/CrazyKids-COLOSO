// Cifra tipo odómetro: cada dígito es un rodillo que gira hasta su valor al aparecer o al cambiar. Lectores de
// pantalla leen el valor completo; los rodillos son decorativos. Cada columna toma el ancho de su dígito final (la
// tipografía de marca no tiene cifras tabulares), así la cifra queda con el espaciado normal.
import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const DIGITS = '0123456789'.split('');

export default function Odometer({ value }) {
  const text = String(value ?? ''),
    still = useReducedMotion(),
    [ready, setReady] = useState(false);
  useEffect(() => {
    if (still) return setReady(true);
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setReady(true))));
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [still]);
  let k = 0;
  return (
    <span className="odo">
      <span className="odo-sr">{text}</span>
      <span className="odo-row" aria-hidden="true">
        {[...text].map((ch, i) =>
          /\d/.test(ch) ? (
            <span className="odo-col" key={i}>
              <span className="odo-sizer">{ch}</span>
              <span className="odo-reel" style={{ '--d': ready ? +ch : 0, '--k': k++ }}>
                {DIGITS.map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          ) : (
            <span className="odo-ch" key={i}>
              {ch}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

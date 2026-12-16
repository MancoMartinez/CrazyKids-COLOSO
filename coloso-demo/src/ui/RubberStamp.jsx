// Sello de marca: cuando un pedido pasa a Despachado o a Incompleto, cae sobre la pantalla un estallido de rayos con el
// estado y el número del pedido (verde al despachar, rojo si queda incompleto). Solo mira los cambios de estado que ya
// ocurrieron; no registra ni cambia nada.
import React, { useEffect, useRef, useState } from 'react';
import Rayos from './Rayos.jsx';

const SELLA = ['Despachado', 'Incompleto'];

export default function RubberStamp({ orders = [] }) {
  const prev = useRef(null),
    [stamp, setStamp] = useState(null);
  useEffect(() => {
    const now = new Map(orders.map((o) => [o.id, o.status]));
    if (prev.current)
      for (const [id, status] of now) {
        const before = prev.current.get(id);
        if (before && before !== status && SELLA.includes(status)) {
          setStamp({ id, status, k: Date.now() });
          break;
        }
      }
    prev.current = now;
  }, [orders]);
  useEffect(() => {
    if (!stamp) return;
    const t = setTimeout(() => setStamp(null), 2000);
    return () => clearTimeout(t);
  }, [stamp]);
  if (!stamp) return null;
  return (
    <div className="rubber-stamp-layer" aria-hidden="true">
      <div key={stamp.k} className={`rubber-stamp ${stamp.status === 'Despachado' ? 'ok' : 'warn'}`}>
        <Rayos className="rubber-stamp-rayos" n={20} rings={[[0.62, 1]]} width={0.1} />
        <b>{stamp.status}</b>
        <small>Pedido {stamp.id}</small>
      </div>
    </div>
  );
}

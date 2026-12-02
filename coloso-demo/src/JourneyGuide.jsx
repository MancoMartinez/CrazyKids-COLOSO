import { Check, Play, ArrowRight, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import icon from './assets/ck-icon.png';

export const journeyPhases = [
  ['Contacto', 'Conoce al cliente', 'inbox', 0, 2],
  ['Pedido', 'Crea el pedido', 'catalog', 2, 5],
  ['Pago', 'Confirma el pago', 'orders', 5, 6],
  ['Entrega', 'Coordina el envío', 'logistics', 6, 9],
  ['Recompra', 'Mantén la relación', 'retention', 9, 11],
];
export function JourneyGuide({ state }) {
  return (
    <nav className="journey-guide" aria-label="Etapas del recorrido">
      {journeyPhases.map(([label, description, route, start, end], i) => {
        const active = state.step >= start && state.step < end,
          done = state.step >= end;
        return (
          <button
            key={label}
            className={`${active ? 'current' : ''} ${done ? 'done' : ''}`}
            aria-current={active ? 'step' : undefined}
            aria-label={`${label}: ${description}`}
            onClick={() => {
              location.hash = '/demo/' + (route === 'catalog' && state.step >= 3 ? 'orders' : route);
            }}
          >
            <span className="phase-node">{done ? <Check size={17} /> : i + 1}</span>
            {i < 4 && (
              <span className="phase-track">
                <motion.i
                  initial={false}
                  animate={{ scaleX: done ? 1 : active ? 0.28 : 0 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                />
              </span>
            )}
            <strong>{label}</strong>
            <small>{description}</small>
          </button>
        );
      })}
    </nav>
  );
}
export function CleanState({ onStart }) {
  return (
    <section className="clean-workspace">
      <div className="clean-mark">
        <img src={icon} alt="" />
      </div>
      <h1>Listo para empezar.</h1>
      <p>Inicia el contacto de Valentina y explica el recorrido desde el primer mensaje hasta la recompra.</p>
      <button className="button primary" onClick={onStart}>
        <Play size={16} />
        Iniciar contacto de ejemplo
        <ArrowRight size={17} />
      </button>
      <div className="clean-hint">
        <MessageCircle size={18} />
        <span>Un solo ejemplo. Reinícialo cuantas veces necesites.</span>
      </div>
      <small>Demo local · Sin mensajes ni pagos reales</small>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { scaleLinear } from 'd3';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { FlowVisual } from './FlowVisual.jsx';
import { journey } from './model.js';
import { playSound } from './sound.js';

export const flowScenes = [
  {
    short: 'Contacto',
    input: 'Mensaje de Valentina',
    output: 'Perfil mayorista',
    detail: 'El bot reúne nombre, tienda, ciudad y tipo de compra. La asesora recibe el contexto para continuar.',
    control: 'La asesora revisa los datos antes de compartir el catálogo.',
  },
  {
    short: 'Catálogo',
    input: 'Perfil completo',
    output: 'Catálogo de la tienda',
    detail:
      'La asesora comparte las referencias con la tienda. El enlace personal conecta la selección con la conversación.',
    control: 'El envío automático del enlace personal forma parte de la propuesta.',
  },
  {
    short: 'Pedido',
    input: 'Tallas y colores',
    output: 'Pedido CK-D2048',
    detail:
      'Valentina distribuye las cantidades por talla y color. El catálogo valida la curva mínima y conserva el detalle del pedido.',
    control: 'El pedido guarda los precios del momento de envío.',
  },
  {
    short: 'Cotización',
    input: 'Detalle del pedido',
    output: 'Cotización enviada',
    detail: 'La asesora revisa referencias y disponibilidad. Registra la cotización y su fecha en el mismo historial.',
    control: 'Confirma flete e impuestos aplicables antes de cobrar.',
  },
  {
    short: 'Aceptación',
    input: 'Cotización enviada',
    output: 'Pedido confirmado',
    detail:
      'La tienda acepta la cotización. La asesora confirma el pedido. Si pasan 48 horas sin respuesta, puede explorar el recordatorio.',
    control: 'El recordatorio exige permiso de contacto y la regla activa.',
  },
  {
    short: 'Pago',
    input: 'Pedido confirmado',
    output: 'Pago verificado',
    detail:
      'La asesora comprueba el ingreso y registra la venta. El sistema habilita la preparación después de esta validación.',
    control: 'Validación humana. Un mensaje del cliente no acredita el pago.',
  },
  {
    short: 'Preparación',
    input: 'Pago verificado',
    output: 'Prendas verificadas',
    detail:
      'Operaciones recibe las referencias, tallas, colores y cantidades. Marca la lista después de verificar cada prenda.',
    control: 'La preparación conserva el estado comercial de venta exitosa.',
  },
  {
    short: 'Despacho',
    input: 'Lista completa',
    output: 'Guía de envío',
    detail:
      'Operaciones registra transportadora y guía. El pedido conserva el evento y la demo simula el aviso por WhatsApp.',
    control: 'Completa la lista y los datos de envío antes de despachar.',
  },
  {
    short: 'Entrega',
    input: 'Pedido en camino',
    output: 'Entrega confirmada',
    detail:
      'Operaciones comprueba la recepción y confirma la entrega. El historial queda disponible para el siguiente contacto.',
    control: 'La confirmación de entrega habilita la revisión de recompra.',
  },
  {
    short: 'Recompra',
    input: 'Pedido entregado',
    output: 'Nueva solicitud',
    detail:
      'Valentina recupera el detalle de su compra. La nueva solicitud conserva la venta anterior y vuelve a revisión comercial.',
    control: 'Valida existencias y precios. La solicitud no equivale a otra venta.',
  },
];
const secondsPerScene = 7,
  duration = flowScenes.length * secondsPerScene;
const position = scaleLinear().domain([0, duration]).range([0, 100]).clamp(true);
const timeLabel = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

export default function FlowExperience() {
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const reduced = useReducedMotion(),
    stage = Math.min(flowScenes.length - 1, Math.floor(time / secondsPerScene));
  const scene = flowScenes[stage],
    moment = journey[stage],
    previous = useRef(stage);
  useEffect(() => {
    if (previous.current !== stage && playing) playSound('step');
    previous.current = stage;
  }, [stage, playing]);
  useEffect(() => {
    if (!playing) return;
    let frame,
      last = performance.now(),
      elapsed = 0;
    const tick = (now) => {
      elapsed += (now - last) / 1000;
      last = now;
      if (elapsed >= 0.08) {
        const delta = elapsed * speed;
        elapsed = 0;
        setTime((t) => Math.min(duration, t + delta));
      }
      frame = requestAnimationFrame(tick);
    };
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', hide);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [playing, speed]);
  useEffect(() => {
    if (time >= duration) setPlaying(false);
  }, [time]);
  function select(i) {
    setTime(Math.max(0, Math.min(flowScenes.length - 1, i)) * secondsPerScene);
    setPlaying(false);
  }
  function toggle() {
    if (time >= duration) setTime(0);
    setPlaying((p) => !p);
  }
  return (
    <section className="flow-experience">
      <header className="flow-heading">
        <div>
          <a href="#/demo/inbox">
            <ArrowLeft size={16} />
            Volver a la conversación
          </a>
          <h1>Un contacto. Todo el recorrido.</h1>
          <p>Sigue a Valentina desde el primer mensaje hasta la siguiente compra.</p>
        </div>
        <span className="flow-explanation-tag">Explicación interactiva · 1:10</span>
      </header>
      <div className="flow-theater">
        <div className="flow-film" role="region" aria-label="Motion graphic del flujo comercial">
          <div className="flow-film-top">
            <span>{String(stage + 1).padStart(2, '0')} / 10</span>
            <span>{moment.actor}</span>
            <span>{playing ? 'Reproduciendo' : time >= duration ? 'Recorrido completo' : 'En pausa'}</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.h2
              key={stage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {moment.title}
            </motion.h2>
          </AnimatePresence>
          <div className="flow-film-scene">
            <FlowVisual phase={stage} playing={playing} large />
            <div className="flow-transfer">
              <span>{scene.input}</span>
              <ArrowRight size={20} />
              <strong>{scene.output}</strong>
            </div>
          </div>
          <div className="flow-caption" aria-live="polite" aria-atomic="true">
            <strong>{scene.short}</strong>
            <p>{scene.detail}</p>
          </div>
        </div>
        <aside className="flow-explainer">
          <h2>Qué cambia en la operación</h2>
          <p>{moment.benefit}</p>
          <div className="flow-control-note">
            <ShieldCheck size={25} />
            <div>
              <h3>Conserva el control</h3>
              <p>{scene.control}</p>
            </div>
          </div>
          <dl>
            <div>
              <dt>Responsable</dt>
              <dd>{moment.actor}</dd>
            </div>
            <div>
              <dt>Alcance</dt>
              <dd>{moment.status}</dd>
            </div>
          </dl>
          <a className="button primary" href={`#/demo/${moment.view}`}>
            Explorar este módulo
            <ArrowRight size={17} />
          </a>
          <small>Esta explicación no cambia los datos ni el avance de la demo.</small>
        </aside>
      </div>
      <div className="flow-player-controls">
        <div className="flow-seek">
          <input
            type="range"
            aria-label="Posición del flujo"
            min="0"
            max={duration}
            step=".1"
            value={time}
            style={{ '--played': `${position(time)}%` }}
            onChange={(e) => {
              setTime(Number(e.target.value));
              setPlaying(false);
            }}
          />
        </div>
        <div className="flow-playback">
          <button
            aria-label="Reiniciar explicación"
            onClick={() => {
              setTime(0);
              setPlaying(false);
            }}
          >
            <RotateCcw size={18} />
          </button>
          <button aria-label="Etapa anterior" disabled={stage === 0} onClick={() => select(stage - 1)}>
            <SkipBack size={19} />
          </button>
          <button
            className="flow-toggle"
            aria-label={playing ? 'Pausar explicación' : 'Reproducir explicación'}
            onClick={toggle}
          >
            {playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
          <button aria-label="Etapa siguiente" disabled={stage === 9} onClick={() => select(stage + 1)}>
            <SkipForward size={19} />
          </button>
          <output aria-label="Tiempo de explicación">
            {timeLabel(time)} <span>/ 1:10</span>
          </output>
          <label className="flow-speed">
            <span>Velocidad</span>
            <select
              aria-label="Velocidad de reproducción"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
            >
              <option value=".75">0.75×</option>
              <option value="1">1×</option>
              <option value="1.5">1.5×</option>
              <option value="2">2×</option>
            </select>
          </label>
        </div>
      </div>
      <nav className="flow-chapters" aria-label="Escenas de la explicación">
        {flowScenes.map((s, i) => (
          <button
            key={s.short}
            className={i === stage ? 'active' : i < stage ? 'past' : ''}
            aria-current={i === stage ? 'step' : undefined}
            onClick={() => select(i)}
          >
            <span>{i < stage ? <Check size={13} /> : String(i + 1).padStart(2, '0')}</span>
            {s.short}
          </button>
        ))}
      </nav>
      {reduced && (
        <p className="flow-reduced">Movimiento reducido activo. La explicación conserva sus etapas y textos.</p>
      )}
    </section>
  );
}

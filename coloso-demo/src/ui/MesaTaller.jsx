// Mesa de marca de la entrada: etiquetas de talla, símbolos de Crazy Kids, estallidos de rayos, bloques de color y el
// lema «TU ONDA, TU MUNDO, TU ROPA.» caen sobre una composición de bloques y se pueden agarrar y lanzar (matter-js).
// Es decorativa: no guarda nada ni toca datos. Con movimiento reducido las piezas quedan quietas, ya apiladas. El
// símbolo 3D y el botón «Sacudir la mesa» las lanzan al aire.
import React, { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import { useReducedMotion } from 'framer-motion';
import CrazyLogo, { MARCA } from './CrazyLogo.jsx';
import Rayos from './Rayos.jsx';

const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint } = Matter;

// Color de fondo y de texto de cada pieza (pares del manual: negro sobre los colores claros y vivos).
const ETIQUETAS = [
  ['2', MARCA.azul, '#fff'],
  ['4', MARCA.rojo, MARCA.negro],
  ['6', MARCA.rosaChicle, MARCA.negro],
  ['8', MARCA.negro, '#fff'],
  ['10', MARCA.azulHielo, MARCA.negro],
  ['12', MARCA.rosaSuave, MARCA.negro],
  ['14', MARCA.azulNeon, '#fff'],
  ['16', MARCA.lima, MARCA.negro],
];
const PIEZAS = [
  ...ETIQUETAS.map(([label, bg, ink], n) => ({ kind: 'talla', label, bg, ink, w: 94, h: 42, n })),
  // símbolos en las versiones del manual: Azul Enérgico, degradado oficial y Negro Profundo
  ...['blue', 'gradient', 'ink'].map((tone, n) => ({ kind: 'simbolo', tone, r: 30, n })),
  ...[MARCA.rosaChicle, MARCA.azulNeon, MARCA.verde, MARCA.rojo].map((c, n) => ({ kind: 'rayos', color: c, r: 24, n })),
  ...[
    ['TU ONDA,', MARCA.negro, '#fff'],
    ['TU MUNDO,', MARCA.azul, '#fff'],
    ['TU ROPA.', MARCA.rojo, MARCA.negro],
  ].map(([label, bg, ink], n) => ({ kind: 'lema', label, bg, ink, w: 138, h: 36, n })),
  ...[MARCA.rosaSuave, MARCA.azulHielo].map((c, n) => ({ kind: 'bloque', color: c, w: 64, h: 52, n })),
];

function Pieza({ p }) {
  if (p.kind === 'simbolo')
    return (
      <span className="mesa-simbolo" style={{ width: p.r * 2, height: p.r * 2 }}>
        <CrazyLogo variant="symbol" tone={p.tone} height={p.r * 1.5} title="" />
      </span>
    );
  if (p.kind === 'rayos')
    return (
      <span className="mesa-rayos" style={{ width: p.r * 2, height: p.r * 2 }}>
        <Rayos n={14} rings={[[0.3, 1]]} width={0.15} color={p.color} />
      </span>
    );
  if (p.kind === 'talla')
    return (
      <span className="mesa-talla" style={{ width: p.w, height: p.h, '--bg': p.bg, '--ink': p.ink }}>
        <small>Talla</small>
        <b>{p.label}</b>
      </span>
    );
  if (p.kind === 'lema')
    return (
      <span className="mesa-lema" style={{ width: p.w, height: p.h, '--bg': p.bg, '--ink': p.ink }}>
        {p.label}
      </span>
    );
  return <span className="mesa-bloque" style={{ width: p.w, height: p.h, '--bg': p.color }} />;
}

export default function MesaTaller() {
  const box = useRef(),
    els = useRef([]),
    still = useReducedMotion();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let W = el.clientWidth,
      H = el.clientHeight;
    const engine = Engine.create({ gravity: { x: 0, y: 1 } });
    const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: 0.6 });
    const floor = wall(W / 2, H + 30, W * 3, 60),
      left = wall(-30, H / 2 - 400, 60, H + 1200),
      right = wall(W + 30, H / 2 - 400, 60, H + 1200);
    const bodies = PIEZAS.map((p, i) => {
      const x = 50 + ((i * 131) % Math.max(120, W - 100)),
        y = -40 - (i % 7) * 46,
        opts = {
          restitution: 0.35,
          friction: 0.5,
          frictionAir: 0.012,
          angle: (i % 5) * 0.4 - 0.8,
          density: 0.002,
        };
      return p.r
        ? Bodies.circle(x, y, p.r, opts)
        : Bodies.rectangle(x, y, p.w, p.h, { ...opts, chamfer: { radius: 4 } });
    });
    Composite.add(engine.world, [floor, left, right, ...bodies]);

    const paint = () => {
      bodies.forEach((b, i) => {
        const node = els.current[i],
          p = PIEZAS[i];
        if (!node) return;
        const w = p.r ? p.r * 2 : p.w,
          h = p.r ? p.r * 2 : p.h;
        // el símbolo de la marca rueda pero queda siempre derecho: el logo no se rota
        const giro = p.kind === 'simbolo' ? 0 : b.angle;
        node.style.transform = `translate(${b.position.x - w / 2}px, ${b.position.y - h / 2}px) rotate(${giro}rad)`;
      });
    };

    if (still) {
      for (let i = 0; i < 600; i++) Engine.update(engine, 1000 / 60);
      paint();
      return () => Engine.clear(engine);
    }

    const mouse = Mouse.create(el);
    ['wheel', 'mousewheel', 'DOMMouseScroll'].forEach((ev) => el.removeEventListener(ev, mouse.mousewheel));
    const grab = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.18, damping: 0.1, render: { visible: false } },
    });
    Composite.add(engine.world, grab);

    let raf = 0,
      on = true,
      last = performance.now();
    const loop = (now) => {
      // Pasos fijos de 1/60 s: en equipos lentos se ponen al día con hasta cuatro pasos por cuadro.
      const steps = Math.min(4, Math.max(1, Math.round((now - last) / 16.7)));
      last = now;
      for (let k = 0; k < steps; k++) Engine.update(engine, 16.7);
      paint();
      raf = on ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (raf) return;
      on = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      on = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()));
    io.observe(el);
    const vis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', vis);
    const ro = new ResizeObserver(() => {
      W = el.clientWidth;
      H = el.clientHeight;
      Body.setPosition(floor, { x: W / 2, y: H + 30 });
      Body.setPosition(right, { x: W + 30, y: H / 2 - 400 });
      bodies.forEach((b) => {
        if (b.position.x > W - 20) Body.setPosition(b, { x: W - 60, y: b.position.y - 40 });
      });
    });
    ro.observe(el);
    const sacudir = () =>
      bodies.forEach((b) => {
        Body.setVelocity(b, {
          x: (Math.random() - 0.5) * 16,
          y: -9 - Math.random() * 9,
        });
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.5);
      });
    addEventListener('taller:sacudir', sacudir);
    start();
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', vis);
      removeEventListener('taller:sacudir', sacudir);
      Mouse.clearSourceEvents?.(mouse);
      Engine.clear(engine);
    };
  }, [still]);

  return (
    <section className="mesa-taller" aria-label="Mesa de marca decorativa">
      <div className="mesa-tapete" ref={box}>
        <span className="mesa-fondo mesa-f1" aria-hidden="true" />
        <span className="mesa-fondo mesa-f2" aria-hidden="true" />
        <span className="mesa-fondo mesa-f3" aria-hidden="true" />
        <Rayos className="mesa-fondo-rayos" n={32} rings={[[0.2, 0.52], [0.58, 1]]} width={0.07} />
        <span className="mesa-rotulo" aria-hidden="true">
          Arrastra y lanza las piezas
        </span>
        <div aria-hidden="true">
          {PIEZAS.map((p, i) => (
            <div key={i} className="mesa-pieza" ref={(n) => (els.current[i] = n)}>
              <Pieza p={p} />
            </div>
          ))}
        </div>
      </div>
      {!still && (
        <button className="wk-btn mesa-sacudir" onClick={() => dispatchEvent(new CustomEvent('taller:sacudir'))}>
          Sacudir la mesa
        </button>
      )}
    </section>
  );
}

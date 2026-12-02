import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Maximize2, Minimize2, PackageCheck } from 'lucide-react';
import { money } from './model.js';
import front from './assets/focus/front.jpg';
import back from './assets/focus/back.jpg';
import side from './assets/focus/side.jpg';
import detail from './assets/focus/detail.jpg';
import hood from './assets/focus/hood.jpg';
import portrait from './assets/focus/portrait.jpg';
import walk from './assets/focus/walk.jpg';
import close from './assets/focus/close.jpg';
import CatalogParticles from './CatalogParticles.jsx';
import RunwayFilm from './RunwayFilm.jsx';
import './showroom.css';

export const focusPhoto = front;
const shots = [
  { src: front, label: 'Frente', note: 'La silueta completa' },
  { src: side, label: 'Perfil', note: 'Una nueva perspectiva' },
  { src: back, label: 'Espalda', note: 'Cada ángulo cuenta' },
  { src: detail, label: 'Detalles', note: 'Acércate a la prenda' },
  { src: hood, label: 'Capucha', note: 'Actitud en cada detalle' },
  { src: portrait, label: 'Retrato', note: 'Hecho para moverse' },
  { src: walk, label: 'En movimiento', note: 'A su propio ritmo' },
  { src: close, label: 'Primer plano', note: 'Mira más de cerca' },
];

// ponytail: this chroma is calibrated for the supplied yellow studio photography.
function StudioMedia({ src, clean, onError }) {
  const host = useRef(null),
    draw = useRef(null),
    cleanRef = useRef(clean);
  cleanRef.current = clean;
  useEffect(() => {
    let renderer,
      texture,
      disposed = false;
    const media = new Image(),
      scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    camera.position.z = 1;
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { picture: { value: null }, clean: { value: clean ? 1 : 0 } },
      vertexShader:
        'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D picture; uniform float clean; varying vec2 vUv;
        void main(){vec4 c=texture2D(picture,vUv); float yellow=smoothstep(.78,.94,c.g/max(c.r,.001))*smoothstep(.08,.24,min(c.r,c.g)-c.b); gl_FragColor=vec4(c.rgb,1.-yellow*clean);}`,
    });
    scene.add(new THREE.Mesh(geometry, material));
    const fail = () => {
      if (!disposed) onError();
    };
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(600, 900);
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.addEventListener('webglcontextlost', fail);
      host.current.appendChild(renderer.domElement);
      draw.current = () => {
        if (disposed || !texture) return;
        material.uniforms.clean.value = cleanRef.current ? 1 : 0;
        renderer.render(scene, camera);
      };
      media.onload = () => {
        if (disposed) return;
        texture = new THREE.Texture(media);
        texture.needsUpdate = true;
        material.uniforms.picture.value = texture;
        draw.current?.();
      };
      media.onerror = fail;
      media.src = src;
    } catch {
      fail();
    }
    return () => {
      disposed = true;
      draw.current = null;
      media.onload = null;
      media.onerror = null;
      texture?.dispose();
      material.dispose();
      geometry.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
    };
  }, [src]);
  useEffect(() => {
    draw.current?.();
  }, [clean]);
  return <div ref={host} className="studio-media" role="img" aria-label="Fotografía del conjunto Focus" />;
}

export default function CatalogShowroom({ product, stock, onChoose }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0),
    [runway, setRunway] = useState(false);
  const [motionOn, setMotionOn] = useState(true),
    [clean, setClean] = useState(true);
  const pointer = useRef({ x: 0, y: 0 }),
    signal = useRef({ playing: true, energy: 0 });
  const [expanded, setExpanded] = useState(false),
    [failed, setFailed] = useState(false);
  const stage = useRef(null),
    root = useRef(null);
  const shot = shots[index];
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.activeElement,
      overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current.querySelector('button')?.focus();
    const trap = (e) => {
      if (e.key !== 'Tab') return;
      const buttons = [...root.current.querySelectorAll('button')].filter((b) => !b.disabled);
      if (e.shiftKey && document.activeElement === buttons[0]) {
        e.preventDefault();
        buttons.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === buttons.at(-1)) {
        e.preventDefault();
        buttons[0]?.focus();
      }
    };
    root.current.addEventListener('keydown', trap);
    const element = root.current;
    return () => {
      document.body.style.overflow = overflow;
      element.removeEventListener('keydown', trap);
      previous?.focus();
    };
  }, [expanded]);
  const choose = (i) => {
    setIndex((i + shots.length) % shots.length);
    setFailed(false);
  };
  const move = (e) => {
    if (reduced || !motionOn || e.pointerType === 'touch') return;
    const rect = stage.current.getBoundingClientRect();
    pointer.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
    };
    stage.current.style.setProperty('--rx', `${(-(e.clientY - rect.top - rect.height / 2) / rect.height) * 5}deg`);
    stage.current.style.setProperty('--ry', `${((e.clientX - rect.left - rect.width / 2) / rect.width) * 9}deg`);
  };
  const reset = () => {
    pointer.current = { x: 0, y: 0 };
    stage.current.style.setProperty('--rx', '0deg');
    stage.current.style.setProperty('--ry', '0deg');
  };
  return (
    <section
      ref={root}
      className={`focus-showroom ${expanded ? 'is-expanded' : ''}`}
      aria-label="Showroom interactivo Focus"
    >
      <div className="showroom-toolbar">
        <span>
          <span className="live-dot" />
          Estudio Crazy Kids
        </span>
        <button
          onClick={() => setExpanded(!expanded)}
          aria-label={expanded ? 'Salir del modo presentación' : 'Modo presentación'}
        >
          {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          <span>{expanded ? 'Volver al catálogo' : 'Presentar'}</span>
        </button>
      </div>
      <div className="showroom-world">
        <div className="showroom-copy">
          <h2>
            Su mundo.
            <br />
            <em>Su estilo.</em>
          </h2>
          <p>Conjunto Focus</p>
          <span className="showroom-color">
            <i />
            Negro / azul petróleo
          </span>
          <div className="showroom-spec">
            <span>Sudadera con capucha</span>
            <span>Pantalón deportivo</span>
          </div>
          <button
            className="showroom-order"
            onClick={() => {
              setExpanded(false);
              onChoose();
            }}
          >
            Elegir tallas <ArrowDown size={17} />
          </button>
          <small>Fotografía real · ficha comercial demo</small>
        </div>
        <div className="showroom-stage" ref={stage} onPointerMove={move} onPointerLeave={reset}>
          <CatalogParticles
            pointer={pointer}
            signal={signal}
            stamp={index}
            active={!runway}
            reduced={!!reduced || !motionOn}
          />
          <div className="stage-word" aria-hidden="true">
            FOCUS
          </div>
          <div className="stage-depth">
            <div className="stage-plinth" />
            <div className="stage-shadow" />
            <div className="stage-model" key={index}>
              {failed ? (
                <img src={shot.src} alt={`Conjunto Focus: ${shot.label}`} />
              ) : (
                <StudioMedia src={shot.src} clean={clean} onError={() => setFailed(true)} />
              )}
            </div>
          </div>
          <div className="stage-caption" aria-live="polite">
            <strong>{shot.note}</strong>
            <span>{`${String(index + 1).padStart(2, '0')} / 08 · ${shot.label}`}</span>
          </div>
        </div>
        <aside className="showroom-inventory">
          <div className="inventory-title">
            <PackageCheck size={19} />
            <span>En el mismo inventario</span>
          </div>
          <strong>
            {stock}
            <small> unidades demo</small>
          </strong>
          <dl>
            <div>
              <dt>Referencia demo</dt>
              <dd>{product.id}</dd>
            </div>
            <div>
              <dt>Mayorista demo</dt>
              <dd>{money(product.price)}</dd>
            </div>
            <div>
              <dt>Curva mínima</dt>
              <dd>{product.min} prendas</dd>
            </div>
          </dl>
          <p>La misma referencia acompaña el pedido, la reserva y el despacho.</p>
          <div className="showroom-peek">
            <img src={detail} alt="Detalle del estampado Focus" />
            <span>
              Diseñado para
              <br />
              <b>verlo de cerca.</b>
            </span>
          </div>
        </aside>
      </div>
      <div className="showroom-controls">
        <div className="view-switch">
          <button className="active" aria-pressed="true" onClick={() => choose(index)}>
            Fotografías
          </button>
          <RunwayFilm onOpenChange={setRunway} />
        </div>
        <div className="media-actions">
          <button
            aria-pressed={motionOn}
            onClick={() => {
              setMotionOn(!motionOn);
              reset();
            }}
          >
            {motionOn ? 'Pausar efectos' : 'Activar efectos'}
          </button>
          <button aria-pressed={clean} onClick={() => setClean(!clean)}>
            {clean ? 'Fondo integrado' : 'Fondo original'}
          </button>
          <button
            aria-label="Restablecer vista"
            onClick={() => {
              choose(0);
              reset();
              setClean(true);
            }}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
      <nav className="showroom-gallery" aria-label="Vistas de la prenda">
        <button className="gallery-arrow" aria-label="Fotografía anterior" onClick={() => choose(index - 1)}>
          <ArrowLeft size={18} />
        </button>
        <div className="gallery-shots">
          {shots.map((s, i) => (
            <button
              key={s.label}
              className={i === index ? 'active' : ''}
              aria-pressed={i === index}
              onClick={() => choose(i)}
            >
              <img src={s.src} alt="" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
        <button className="gallery-arrow" aria-label="Fotografía siguiente" onClick={() => choose(index + 1)}>
          <ArrowRight size={18} />
        </button>
      </nav>
      <footer className="showroom-note">
        <span>Mueve el cursor para explorar la profundidad.</span>
        <span>Escena 2.5D con fotografías y video reales.</span>
      </footer>
    </section>
  );
}

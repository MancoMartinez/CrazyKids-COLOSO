// El símbolo oficial de Crazy Kids en 3D: el vector de logo versiones.pdf extruido, con el degradado de marca de Azul
// Enérgico (arriba) a Rosa Chicle (abajo). Aparece con un rebote, sigue el puntero, flota y, al tocarlo, gira y
// sacude la mesa de la entrada. Sin WebGL queda el símbolo plano.
import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import { PATHS, BOXES } from './logoPaths.js';
import CrazyLogo, { MARCA } from './CrazyLogo.jsx';

const [BX, BY, BW, BH] = BOXES.symbol;
const ALTO = 1.75,
  S = ALTO / BH;

function symbolGeometry() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${PATHS.symV}"/></svg>`;
  const shapes = new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 12,
    bevelEnabled: true,
    bevelThickness: 2,
    bevelSize: 1,
    bevelSegments: 3,
    curveSegments: 12,
  });
  const pos = geo.attributes.position,
    col = new Float32Array(pos.count * 3),
    top = new THREE.Color(MARCA.azul),
    mid = new THREE.Color('#8f55e0'),
    bot = new THREE.Color(MARCA.rosaChicle),
    c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - BY) / BH));
    if (t < 0.12) c.copy(top);
    else if (t < 0.55) c.copy(top).lerp(mid, (t - 0.12) / 0.43);
    else c.copy(mid).lerp(bot, (t - 0.55) / 0.45);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.translate(-(BX + BW / 2), -(BY + BH / 2), -7);
  geo.computeVertexNormals();
  return geo;
}

const easeOutBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

function Figure({ still }) {
  const group = useRef(),
    born = useRef(null),
    spin = useRef(0),
    target = useRef({ x: 0, y: 0 });
  const geo = useMemo(symbolGeometry, []);
  useEffect(() => {
    const move = (e) => {
      target.current = {
        x: (e.clientX / innerWidth - 0.5) * 2,
        y: (e.clientY / innerHeight - 0.5) * 2,
      };
    };
    addEventListener('pointermove', move);
    return () => removeEventListener('pointermove', move);
  }, []);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (born.current == null) born.current = t;
    const k = still ? 1 : Math.min(1, (t - born.current) / 0.9);
    g.scale.setScalar(Math.max(0.001, still ? 1 : easeOutBack(k)));
    spin.current *= Math.pow(0.04, dt);
    const ty = target.current.x * 0.45 + (still ? 0 : Math.sin(t * 0.4) * 0.12),
      tx = target.current.y * 0.3;
    g.rotation.y += (ty - g.rotation.y) * Math.min(1, dt * 3) + spin.current * dt;
    g.rotation.x += (tx - g.rotation.x) * Math.min(1, dt * 3);
    g.position.y = still ? 0 : Math.sin(t * 1.1) * 0.05;
  });
  const shake = () => {
    spin.current = 14;
    dispatchEvent(new CustomEvent('taller:sacudir'));
  };
  return (
    <group
      ref={group}
      onClick={shake}
      onPointerOver={() => (document.body.style.cursor = 'grab')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <mesh geometry={geo} scale={[S, -S, S]} castShadow>
        <meshStandardMaterial vertexColors roughness={0.5} metalness={0.02} />
      </mesh>
    </group>
  );
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}

export default function BrandMark3D({ size = 300 }) {
  const still = useReducedMotion();
  const [gl] = useState(hasWebGL);
  const fallback = (
    <div className="brand-3d brand-3d-plano" style={{ width: size, height: size }} aria-hidden="true">
      <CrazyLogo variant="symbol" tone="gradient" height={Math.round(size * 0.78)} />
    </div>
  );
  if (!gl) return fallback;
  return (
    <div className="brand-3d" style={{ width: size, height: size }} aria-hidden="true">
      <Guard fallback={fallback}>
        <Canvas
          dpr={[1, 2]}
          frameloop={still ? 'demand' : 'always'}
          camera={{ position: [0, 0, 4.1], fov: 34 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={1.4} />
          <directionalLight position={[3, 4, 5]} intensity={2.1} />
          <directionalLight position={[-4, -2, 2]} intensity={0.6} />
          <Figure still={still} />
          <ContactShadows position={[0, -1.25, 0]} opacity={0.28} scale={4} blur={2.6} far={2.2} color="#201e1f" />
        </Canvas>
      </Guard>
    </div>
  );
}

// Cinta métrica 3D del catálogo: una cinta de modista en Rosa Chicle enrollada en espiral, con sus centímetros impresos y las fotos
// de estudio de la referencia CK-1210 pegadas encima. Gira sola despacio, se arrastra con el dedo o el mouse, y
// queda quieta con movimiento reducido. Sin WebGL no se muestra (el catálogo sigue igual debajo).
import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import front from './assets/focus/front.jpg';
import back from './assets/focus/back.jpg';
import side from './assets/focus/side.jpg';
import detail from './assets/focus/detail.jpg';
import hood from './assets/focus/hood.jpg';
import portrait from './assets/focus/portrait.jpg';
import walk from './assets/focus/walk.jpg';
import close from './assets/focus/close.jpg';

const FOTOS = [front, side, back, detail, hood, portrait, walk, close];
const R = 2.7,
  VUELTAS = 1.7,
  ALTO = 3.6,
  ANCHO = 1.62,
  N = 480;
const punto = (t) => {
  const a = t * Math.PI * 2 * VUELTAS;
  return new THREE.Vector3(Math.sin(a) * R, (t - 0.5) * ALTO, Math.cos(a) * R);
};

function cintaTextura(largo) {
  const c = document.createElement('canvas');
  c.width = 4096;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#fd8dc8');
  grad.addColorStop(0.5, '#fc7abe');
  grad.addColorStop(1, '#f566b0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4096, 256);
  const cm = Math.round(largo * 10),
    paso = 4096 / cm;
  g.fillStyle = '#201e1f';
  g.font = "800 16px 'Antarctica', sans-serif";
  g.textAlign = 'center';
  for (let i = 0; i <= cm; i++) {
    const x = i * paso,
      largoTic = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11;
    g.fillRect(x, 0, 1.4, largoTic);
    g.fillRect(x, 256 - largoTic, 1.4, largoTic);
    if (i % 10 === 0 && i > 0) {
      g.fillText(String(i), x, 50);
      g.fillText(String(i), x, 256 - 38);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function Cinta({ still, drag }) {
  const group = useRef();
  const fotos = useLoader(THREE.TextureLoader, FOTOS);
  fotos.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  const { geo, tex, placas } = useMemo(() => {
    const pos = [],
      uv = [],
      idx = [];
    let largo = 0,
      prev = punto(0);
    const sAt = [0];
    for (let i = 1; i <= N; i++) {
      const p = punto(i / N);
      largo += p.distanceTo(prev);
      sAt.push(largo);
      prev = p;
    }
    for (let i = 0; i <= N; i++) {
      const p = punto(i / N);
      pos.push(p.x, p.y - ANCHO / 2, p.z, p.x, p.y + ANCHO / 2, p.z);
      uv.push(sAt[i] / largo, 0, sAt[i] / largo, 1);
      if (i < N) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const placas = FOTOS.map((_, i) => {
      const t = (i + 0.5) / FOTOS.length,
        p = punto(t),
        out = new THREE.Vector3(p.x, 0, p.z).normalize();
      return {
        pos: p.clone().addScaledVector(out, 0.09),
        rotY: Math.atan2(out.x, out.z),
      };
    });
    return { geo, tex: cintaTextura(largo), placas };
  }, []);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    if (!still && !drag.current.down) drag.current.v += (0.12 - drag.current.v) * Math.min(1, dt * 0.8);
    g.rotation.y += drag.current.v * dt;
    drag.current.v *= drag.current.down ? 1 : 0.995;
    g.rotation.x = -0.12 + Math.sin(state.clock.elapsedTime * 0.3) * (still ? 0 : 0.03);
  });
  return (
    <group rotation={[0, 0, -0.18]}>
      <group ref={group}>
        <mesh geometry={geo}>
          <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.55} metalness={0.05} />
        </mesh>
        {placas.map((p, i) => (
          <group key={i} position={p.pos} rotation={[0, p.rotY, (i % 2 ? 1 : -1) * 0.05]}>
            <mesh position={[0, -0.05, -0.006]}>
              <planeGeometry args={[1.12, 1.48]} />
              <meshStandardMaterial color="#ffffff" roughness={0.85} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <planeGeometry args={[1.0, 1.24]} />
              <meshStandardMaterial map={fotos[i]} roughness={0.7} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

export default function CintaMetrica3D() {
  const still = useReducedMotion();
  const [gl] = useState(() => {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  });
  const drag = useRef({ down: false, x: 0, v: 0.12 });
  useEffect(() => {
    const up = () => (drag.current.down = false);
    addEventListener('pointerup', up);
    return () => removeEventListener('pointerup', up);
  }, []);
  if (!gl) return null;
  return (
    <section className="cinta-3d" aria-label="Fotos de estudio de la referencia CK-1210 en una cinta métrica">
      <div
        className="cinta-3d-lienzo"
        onPointerDown={(e) => {
          drag.current.down = true;
          drag.current.x = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!drag.current.down) return;
          drag.current.v = (e.clientX - drag.current.x) * 0.25;
          drag.current.x = e.clientX;
        }}
      >
        <Guard>
          <Canvas
            dpr={[1, 2]}
            frameloop="always"
            camera={{ position: [0, 0.1, 10.4], fov: 40 }}
            gl={{ antialias: true, powerPreference: 'low-power' }}
          >
            <ambientLight intensity={1.1} />
            <directionalLight position={[3, 4, 6]} intensity={1.6} />
            <directionalLight position={[-5, -1, 2]} intensity={0.5} />
            <React.Suspense fallback={null}>
              <Cinta still={still} drag={drag} />
            </React.Suspense>
          </Canvas>
        </Guard>
      </div>
      <p className="cinta-3d-rotulo" aria-hidden="true">
        CK-1210 · fotos de estudio · arrastra para girar la cinta
      </p>
    </section>
  );
}

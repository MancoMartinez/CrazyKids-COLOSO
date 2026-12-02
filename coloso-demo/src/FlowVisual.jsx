import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, AdaptiveDpr } from '@react-three/drei';
import { useSpring } from '@react-spring/three';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { Play, ChevronRight, MessageCircle, ShoppingBag } from 'lucide-react';

class VisualBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="flow-fallback">
        <MessageCircle />
        <span>Contacto → Pedido → Entrega</span>
        <ShoppingBag />
      </div>
    ) : (
      this.props.children
    );
  }
}
function Tile({ position, purple, kind = 0 }) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.strokeStyle = purple ? '#ffffff' : '#6d6f94';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (kind === 0) {
      g.beginPath();
      g.roundRect(47, 48, 162, 132, 23);
      g.stroke();
      g.beginPath();
      g.moveTo(79, 180);
      g.lineTo(68, 213);
      g.lineTo(117, 180);
      g.stroke();
      g.beginPath();
      g.moveTo(78, 95);
      g.lineTo(176, 95);
      g.moveTo(78, 132);
      g.lineTo(142, 132);
      g.stroke();
    } else if (kind === 1) {
      g.strokeRect(60, 69, 136, 150);
      g.beginPath();
      g.arc(128, 70, 35, Math.PI, 0);
      g.stroke();
      g.beginPath();
      g.moveTo(90, 123);
      g.lineTo(166, 123);
      g.moveTo(90, 160);
      g.lineTo(145, 160);
      g.stroke();
    } else if (kind === 2) {
      g.beginPath();
      g.roundRect(38, 66, 180, 129, 16);
      g.stroke();
      g.beginPath();
      g.moveTo(38, 104);
      g.lineTo(218, 104);
      g.moveTo(74, 151);
      g.lineTo(106, 177);
      g.lineTo(172, 126);
      g.stroke();
    } else if (kind === 3) {
      g.strokeRect(50, 61, 156, 153);
      g.beginPath();
      g.moveTo(50, 104);
      g.lineTo(206, 104);
      g.moveTo(128, 61);
      g.lineTo(128, 135);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(128, 128, 76, 0.25, Math.PI * 1.72);
      g.stroke();
      g.beginPath();
      g.moveTo(150, 48);
      g.lineTo(177, 70);
      g.lineTo(181, 32);
      g.stroke();
    }
    if (kind === 0) {
      g.clearRect(0, 0, 256, 256);
      g.fillStyle = '#28304e';
      g.font = '23px Arial';
      ['Hola, Valentina.', 'Te comparto el catálogo', 'de Crazy Kids.'].forEach((line, i) =>
        g.fillText(line, 9, 74 + i * 36),
      );
    }
    if (kind === 1) {
      g.clearRect(0, 0, 256, 256);
      g.lineWidth = 5;
      g.strokeStyle = '#fff';
      g.strokeRect(27, 32, 46, 41);
      g.beginPath();
      g.moveTo(20, 23);
      g.lineTo(28, 23);
      g.lineTo(38, 77);
      g.stroke();
      g.fillStyle = '#fff';
      g.font = '23px Arial';
      g.fillText('Pedido creado', 23, 124);
      g.globalAlpha = 0.5;
      g.beginPath();
      g.roundRect(23, 155, 197, 14, 7);
      g.fill();
      g.beginPath();
      g.roundRect(23, 186, 150, 14, 7);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [kind, purple]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position} scale={[1, 0.85, 1]} rotation={[0.04, purple ? -0.12 : 0.12, purple ? 0 : 0.03]}>
      <RoundedBox args={[1.45, 1.48, 0.16]} radius={0.1} smoothness={4}>
        <meshPhysicalMaterial
          color={purple ? '#4d29de' : '#ffffff'}
          emissive={purple ? '#180848' : '#f0f0ff'}
          emissiveIntensity={purple ? 0.1 : 0.85}
          roughness={0.35}
          metalness={0}
          clearcoat={0.45}
        />
      </RoundedBox>
      <mesh position={[0, 0.02, 0.089]}>
        <planeGeometry args={[1.22, 1.23]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
function Objects({ phase, reduced, playing }) {
  const left = useRef(),
    right = useRef(),
    particles = useRef();
  const positions = useMemo(() => new Float32Array(540 * 3), []);
  const colors = useMemo(() => {
    const a = new Float32Array(540 * 3);
    for (let i = 0; i < 540; i++) {
      const c = new THREE.Color().lerpColors(new THREE.Color('#5145ff'), new THREE.Color('#fb79be'), i / 540);
      a.set([c.r, c.g, c.b], i * 3);
    }
    return a;
  }, []);
  const seeds = useMemo(
    () =>
      Array.from({ length: 540 }, (_, i) => ({
        u: ((i * 73) % 541) / 541,
        v: Math.sin(i * 24.7),
        w: Math.cos(i * 13.1),
      })),
    [],
  );
  const clock = useRef(0);
  const spring = useSpring({
    rotate: phase * 0.12,
    config: { mass: 1, tension: 100, friction: 25 },
    immediate: reduced,
  });
  useFrame((s, dt) => {
    if (!reduced && playing) clock.current += Math.min(dt, 0.05);
    const t = clock.current;
    if (left.current) {
      left.current.rotation.y = spring.rotate.get() + (!reduced ? s.pointer.x * 0.11 : 0);
      left.current.position.y = reduced ? 0 : Math.sin(t * 0.8) * 0.055;
    }
    if (right.current) right.current.position.y = reduced ? 0 : Math.sin(t * 0.8 + 2) * 0.075;
    seeds.forEach((p, i) => {
      const u = (p.u + t * 0.2) % 1;
      positions[i * 3] = -1.28 + u * 2.56;
      positions[i * 3 + 1] = Math.sin(u * Math.PI * 2 + t * 0.7) * 0.09 + p.v * 0.6 * (0.2 + Math.abs(u - 0.5));
      positions[i * 3 + 2] = p.w * 0.14;
    });
    if (particles.current) particles.current.geometry.attributes.position.needsUpdate = true;
  });
  const types = [0, 0, 1, 1, 1, 2, 3, 3, 3, 4];
  return (
    <>
      <ambientLight intensity={1.8} />
      <directionalLight position={[-3, 5, 6]} intensity={3} />
      <pointLight position={[3, 1, 3]} intensity={6} color="#ffffff" />
      <group ref={left}>
        <Tile position={[-1.8, 0, 0]} kind={types[Math.max(0, phase - 1)]} />
      </group>
      <group ref={right}>
        <Tile position={[1.8, 0, 0.12]} purple kind={types[phase] ?? 4} />
      </group>
      <points ref={particles}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={540} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={540} array={colors} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.024} vertexColors transparent opacity={0.8} depthWrite={false} sizeAttenuation />
      </points>
    </>
  );
}
function PreviewCamera() {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(1, 2.9 / aspect) / 7));
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  return null;
}
export function FlowVisual({ phase = 2, playing = true, large = false }) {
  const ref = useRef(),
    reduced = useReducedMotion(),
    [visible, setVisible] = useState(true),
    [lost, setLost] = useState(false);
  useEffect(() => {
    let intersecting = true;
    const update = () => setVisible(intersecting && !document.hidden);
    document.addEventListener('visibilitychange', update);
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      update();
    });
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return (
    <div ref={ref} className={`flow-visual ${large ? 'large' : ''}`} aria-hidden="true">
      <VisualBoundary>
        {lost ? (
          <div className="flow-fallback">
            <MessageCircle />
            <span>Contacto → Pedido → Entrega</span>
            <ShoppingBag />
          </div>
        ) : (
          <Canvas
            camera={{ position: [0, 0, 7], fov: large ? 36 : 18 }}
            dpr={[1, 1.5]}
            frameloop={visible && !reduced && playing ? 'always' : 'demand'}
            gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
            onCreated={({ gl }) =>
              gl.domElement.addEventListener(
                'webglcontextlost',
                (e) => {
                  e.preventDefault();
                  setLost(true);
                },
                { once: true },
              )
            }
          >
            {!large && <PreviewCamera />}
            <Objects phase={phase} reduced={reduced} playing={playing && visible} />
            <AdaptiveDpr />
          </Canvas>
        )}
      </VisualBoundary>
    </div>
  );
}
export function FlowPreview() {
  const [active, setActive] = useState(false);
  return (
    <a
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      className="flow-preview"
      href="#/demo/flow"
    >
      <div className="flow-preview-heading">
        <h2>Explora el flujo completo</h2>
        <ChevronRight size={19} />
      </div>
      <p>Mira cómo esta conversación se convierte en un pedido, paso a paso.</p>
      <div className="flow-preview-stage">
        <FlowVisual playing={active} />
        <span className="flow-preview-play">
          <Play size={22} fill="currentColor" />
        </span>
      </div>
      <small>Del chat al pedido, en un solo flujo.</small>
    </a>
  );
}

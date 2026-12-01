import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, Line } from '@react-three/drei';
import { useSpring } from '@react-spring/three';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import Estallido from './original/escena/Estallido.jsx';
import icon from './assets/ck-icon.png';

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="scene-fallback"><img src={icon} alt="" /></div> : this.props.children; }
}
const framing = { logo: [4.5, 1.35, .05, 1.08], canal: [4.6, 1.35, .02, 1.2], piezas: [4.5, 1.4, 0, 1.17], cruce: [4.4, 1.42, .07, 1.13], embudo: [4.6, 1.5, .04, 1.25], orbita: [4.8, 1.4, 0, 1.2], red: [4.4, 1.4, 0, 1.1] };
function World({ shape, narrow, demo, reduced, pulse }) {
  const group = useRef(), orbits = useRef(), pointer = useRef({ x: 0, y: 0 });
  const targetPointer = useRef({ x: 0, y: 0 });
  useEffect(() => { const move = e => { targetPointer.current = { x: e.clientX / window.innerWidth * 2 - 1, y: 1 - e.clientY / window.innerHeight * 2 }; }; window.addEventListener('pointermove', move, { passive: true }); return () => window.removeEventListener('pointermove', move); }, []);
  const [z, x, y, scale] = framing[shape] || framing.logo;
  const spring = useSpring({ z: narrow ? 5.6 : z, x: narrow ? 0 : demo ? 2.5 : x, y: narrow ? -.45 : y, scale: narrow ? .95 : scale, immediate: reduced, config: { mass: 1.1, tension: 80, friction: 26 } });
  const rings = useMemo(() => [0, 1].map(j => Array.from({ length: 121 }, (_, i) => { const a = i / 120 * Math.PI * 2; return [Math.cos(a) * (1.4 + j * .18), Math.sin(a) * (1.4 + j * .18), 0]; })), []);
  useFrame((s, dt) => {
    const t = Math.min(dt, .05); s.camera.position.z = spring.z.get();
    if (!group.current) return;
    group.current.position.set(spring.x.get(), spring.y.get(), 0); group.current.scale.setScalar(spring.scale.get());
    if (reduced) return;
    pointer.current.x = THREE.MathUtils.damp(pointer.current.x, targetPointer.current.x * .18, 3, t); pointer.current.y = THREE.MathUtils.damp(pointer.current.y, -targetPointer.current.y * .12, 3, t);
    group.current.rotation.y = pointer.current.x; group.current.rotation.x = pointer.current.y; group.current.rotation.z = Math.sin(s.clock.elapsedTime * .14) * .025;
    if (orbits.current) orbits.current.rotation.z += t * .035;
  });
  return <group ref={group}><Estallido key={narrow ? 'mobile' : 'desktop'} forma={shape} cantidad={narrow ? 6000 : 14000} reduced={reduced} pulse={pulse} /><group ref={orbits} rotation={[.6, -.4, .2]}>{rings.map((points, i) => <Line key={i} points={points} color={i ? '#FB79BE' : '#6350ff'} lineWidth={.6} transparent opacity={demo ? .08 : .16} depthWrite={false} />)}</group></group>;
}
export default function Scene({ shape, demo, cover, pulse }) {
  const reduced = useReducedMotion(), [narrow, setNarrow] = useState(window.innerWidth < 800), [lost, setLost] = useState(false);
  useEffect(() => { const update = () => setNarrow(window.innerWidth < 800); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update); }, []);
  return <div className={`stellar-scene ${demo ? 'scene-demo' : ''} ${cover ? 'scene-cover' : ''}`} data-shape={shape} aria-hidden="true"><div className="stellar-glow" /><SceneBoundary>{lost ? <div className="scene-fallback"><img src={icon} alt="" /></div> : <Canvas dpr={[1, 1.8]} camera={{ position: [0, 0, 4.1], fov: 42 }} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); setLost(true); }, { once: true }); }}><Suspense fallback={null}><World shape={shape} narrow={narrow} demo={demo} reduced={reduced} pulse={pulse} /></Suspense><AdaptiveDpr pixelated /></Canvas>}</SceneBoundary></div>;
}

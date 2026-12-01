import { Component, Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import Puntos from './Puntos.jsx'

class Red extends Component {
  state = { roto: false }
  static getDerivedStateFromError() { return { roto: true } }
  render() { return this.state.roto ? <div className="escena-caida" /> : this.props.children }
}

/* Polvo de fondo. Da profundidad y se mueve con el puntero, así el
   escenario deja de ser un fondo plano detrás de la figura. */
function Polvo({ cantidad = 1200 }) {
  const malla = useRef()
  const pos = useMemo(() => {
    const a = new Float32Array(cantidad * 3)
    for (let i = 0; i < cantidad; i++) {
      a[i * 3] = (Math.random() - 0.5) * 16
      a[i * 3 + 1] = (Math.random() - 0.5) * 10
      a[i * 3 + 2] = -2 - Math.random() * 9
    }
    return a
  }, [cantidad])
  useFrame((s, dt) => {
    if (!malla.current) return
    malla.current.rotation.z += dt * 0.006
    malla.current.position.x = THREE.MathUtils.damp(malla.current.position.x, s.pointer.x * 0.5, 2, Math.min(dt, 0.05))
    malla.current.position.y = THREE.MathUtils.damp(malla.current.position.y, s.pointer.y * 0.3, 2, Math.min(dt, 0.05))
  })
  return (
    <points ref={malla} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry>
      <pointsMaterial size={0.016} color="#8b7aff" transparent opacity={0.5} depthWrite={false} sizeAttenuation />
    </points>
  )
}

/* Halo detrás de la figura. Un degradado radial que se calienta con el
   avance del circuito. Nada de esto es una imagen: es un shader. */
const haloFrag = /* glsl */ `
  varying vec2 vUv;
  uniform float uTono;
  uniform float uFuerza;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 3.0) * uFuerza;
    vec3 frio = vec3(0.176, 0.157, 0.62);
    vec3 caliente = vec3(0.58, 0.20, 0.50);
    gl_FragColor = vec4(mix(frio, caliente, uTono), a);
  }
`
function Halo({ progreso }) {
  const u = useRef({ uTono: { value: 0 }, uFuerza: { value: 0.55 } }).current
  useFrame((_, dt) => {
    const p = Math.min(9, Math.max(0, progreso.current || 0))
    u.uTono.value = THREE.MathUtils.damp(u.uTono.value, Math.sin((p / 9) * Math.PI), 2, Math.min(dt, 0.05))
  })
  return (
    <mesh position={[0, 0.3, -1.6]}>
      <planeGeometry args={[7, 7]} />
      <shaderMaterial
        transparent depthWrite={false} blending={THREE.AdditiveBlending}
        uniforms={u}
        vertexShader={'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'}
        fragmentShader={haloFrag}
      />
    </mesh>
  )
}

function Mundo({ progreso, pulso, camara, cantidad, claro, alza = 0 }) {
  const grupo = useRef()
  const puntero = useRef({ x: 0, y: 0 })
  const { camera } = useThree()

  useFrame((s, delta) => {
    const dt = Math.min(delta, 0.05)
    const meta = camara?.current || { z: 3.4, y: 0, giro: 0 }
    camera.position.z = THREE.MathUtils.damp(camera.position.z, meta.z, 2.2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, meta.y, 2.2, dt)
    camera.lookAt(0, 0, 0)

    if (!grupo.current) return
    puntero.current.x = THREE.MathUtils.damp(puntero.current.x, s.pointer.x * 0.14 + (meta.giro || 0), 2.4, dt)
    puntero.current.y = THREE.MathUtils.damp(puntero.current.y, -s.pointer.y * 0.09, 2.4, dt)
    grupo.current.rotation.y = puntero.current.x
    grupo.current.rotation.x = puntero.current.y
    grupo.current.rotation.z = Math.sin(s.clock.elapsedTime * 0.12) * 0.018
    grupo.current.position.y = THREE.MathUtils.damp(grupo.current.position.y, alza, 3, dt)
  })

  return (
    <>
      {!claro && <Polvo />}
      <Halo progreso={progreso} />
      <group ref={grupo}>
        <Puntos progreso={progreso} pulso={pulso} cantidad={cantidad} claro={claro} />
      </group>
    </>
  )
}

export default function Escena({ progreso, pulso, camara, claro = false, efectos = true, clase = '', alza = 0 }) {
  const angosto = typeof window !== 'undefined' && window.innerWidth < 800
  const cantidad = angosto ? 6000 : 14000
  return (
    <div className={`escena ${clase}`} aria-hidden="true">
      <Red>
        <Canvas
          dpr={[1, 1.8]}
          camera={{ position: [0, 0, angosto ? 4.6 : 3.4], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <Mundo progreso={progreso} pulso={pulso} camara={camara} cantidad={cantidad} claro={claro} alza={alza} />
          </Suspense>
          {efectos && !claro && (
            <EffectComposer disableNormalPass>
              <Bloom intensity={1.15} luminanceThreshold={0.1} luminanceSmoothing={0.42} mipmapBlur radius={0.8} />
              <Vignette offset={0.32} darkness={0.46} />
            </EffectComposer>
          )}
          <AdaptiveDpr pixelated />
        </Canvas>
      </Red>
    </div>
  )
}

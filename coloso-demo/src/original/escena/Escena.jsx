import { Suspense, useRef, useState, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { AdaptiveDpr, Preload } from '@react-three/drei'
import { useSpring } from '@react-spring/three'
import * as THREE from 'three'
import Estallido from './Estallido.jsx'

/* Encuadre por forma. La cámara viaja con resorte entre secciones, y
   la figura se corre a la derecha solo cuando hay ancho para el texto. */
const ENCUADRE = {
  logo:   { z: 3.55, x: 1.02, y: 0.10, esc: 1.14 },
  cruce:  { z: 3.30, x: 0.92, y: 0.02, esc: 1.05 },
  canal:  { z: 2.95, x: 0.95, y: 0.00, esc: 1.00 },
  piezas: { z: 3.45, x: 0.98, y: 0.04, esc: 1.02 },
  embudo: { z: 3.60, x: 0.98, y: 0.06, esc: 1.00 },
}

function Halo() {
  const ref = useRef()
  useFrame((st) => {
    if (ref.current) ref.current.material.uniforms.uT.value = st.clock.elapsedTime
  })
  return (
    <mesh ref={ref} position={[0, 0, -0.5]}>
      <circleGeometry args={[1.75, 64]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{ uT: { value: 0 } }}
        vertexShader={`
          varying vec2 vUv;
          void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
        `}
        fragmentShader={`
          varying vec2 vUv; uniform float uT;
          void main(){
            float d = length(vUv - 0.5) * 2.0;
            float a = 1.0 - smoothstep(0.0, 1.0, d);   // edge0 < edge1, obligatorio
            float pulso = 0.85 + 0.15 * sin(uT * 0.5);
            vec3 c = mix(vec3(0.98,0.47,0.75), vec3(0.22,0.22,1.0), smoothstep(0.0,1.0,vUv.y));
            gl_FragColor = vec4(c, a * a * 0.15 * pulso);
          }
        `}
      />
    </mesh>
  )
}

function Rig({ forma, angosto }) {
  const grupo = useRef()
  const { size } = useThree()
  const meta = ENCUADRE[forma] || ENCUADRE.logo
  const puntero = useRef({ x: 0, y: 0 })

  const [{ z, x, y, esc }] = useSpring(
    () => ({
      z: angosto ? meta.z * 1.36 : meta.z,
      x: angosto ? 0 : meta.x,
      y: meta.y,
      esc: angosto ? meta.esc * 0.82 : meta.esc,
      config: { mass: 1.1, tension: 92, friction: 26 },
    }),
    [forma, angosto, size.width]
  )

  useFrame((st, dt) => {
    const paso = Math.min(dt, 0.05)
    puntero.current.x = THREE.MathUtils.damp(puntero.current.x, st.pointer.x * 0.26, 3, paso)
    puntero.current.y = THREE.MathUtils.damp(puntero.current.y, st.pointer.y * 0.18, 3, paso)
    st.camera.position.z = z.get()
    st.camera.updateProjectionMatrix()
    if (grupo.current) {
      grupo.current.position.x = x.get()
      grupo.current.position.y = y.get()
      grupo.current.scale.setScalar(esc.get())
      grupo.current.rotation.y = puntero.current.x
      grupo.current.rotation.x = puntero.current.y
      grupo.current.rotation.z = Math.sin(st.clock.elapsedTime * 0.18) * 0.035
    }
  })

  return (
    <group ref={grupo}>
      <Halo />
      <Estallido forma={forma} cantidad={angosto ? 6000 : 14000} />
    </group>
  )
}

export default function Escena({ forma = 'logo', modo = 'portada' }) {
  const [angosto, setAngosto] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  )
  useEffect(() => {
    const f = () => setAngosto(window.innerWidth < 900)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])

  const portada = modo === 'portada'

  /* En la portada el estallido manda: fondo noche y opacidad plena.
     Dentro del documento queda de fondo, atenuado y recortado al
     margen derecho, para no pelear con el texto. */
  const estilo = portada
    ? { opacity: 1, background: '#07060F', WebkitMaskImage: 'none', maskImage: 'none' }
    : {
        opacity: angosto ? 0 : 0.42,
        background: 'transparent',
        WebkitMaskImage: 'linear-gradient(90deg, transparent 46%, #000 82%)',
        maskImage: 'linear-gradient(90deg, transparent 46%, #000 82%)',
      }

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        transition: 'opacity .7s cubic-bezier(.16,1,.3,1), background .7s',
        ...estilo,
      }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 3.55], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        {portada && <color attach="background" args={['#07060F']} />}
        {portada && <fogExp2 attach="fog" args={['#07060F', 0.14]} />}
        <Suspense fallback={null}>
          <Rig forma={forma} angosto={angosto} />
          <Preload all />
        </Suspense>
        <AdaptiveDpr pixelated />
      </Canvas>
    </div>
  )
}

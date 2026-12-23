import { useMemo, useRef, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Noise, Vignette, ChromaticAberration } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { FORMACIONES, N, hash } from './formations.js'

// ?warp acelera la simulación (solo para revisar cuadros con una GPU lenta)
const WARP = typeof location !== 'undefined' && new URLSearchParams(location.search).has('warp') ? 10 : 1

const vert = /* glsl */`
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vFade;
  uniform float uPx;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPx * (10.0 / -mv.z);
    vColor = aColor;
    vFade = smoothstep(26.0, 6.0, -mv.z);
  }
`
const frag = /* glsl */`
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    float a = smoothstep(0.5, 0.0, d);
    a = a * a;
    gl_FragColor = vec4(vColor * (0.55 + a * 0.9), a * vFade);
  }
`

function Particulas({ formacion, extraRef }) {
  const { gl } = useThree()
  const seeds = useMemo(() => {
    const s = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) { s[i * 3] = hash(i + 0.1); s[i * 3 + 1] = hash(i * 1.7 + 3.3); s[i * 3 + 2] = hash(i * 2.9 + 7.7) }
    return s
  }, [])
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (seeds[i * 3] - 0.5) * 30; pos[i * 3 + 1] = (seeds[i * 3 + 1] - 0.5) * 20; pos[i * 3 + 2] = -10 - seeds[i * 3 + 2] * 10
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(N * 3).fill(0.4), 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(N).fill(0.5), 1))
    return g
  }, [seeds])
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 5 * Math.min(gl.getPixelRatio(), 2) } },
  }), [gl])

  const agitar = useRef(1)
  const prev = useRef(formacion)
  useEffect(() => { if (prev.current !== formacion) { agitar.current = 1; prev.current = formacion } }, [formacion])

  const o = useMemo(() => ({ x: 0, y: 0, z: 0, c: [1, 1, 1], s: 1 }), [])
  const grupo = useRef()

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05) * WARP
    const t = state.clock.elapsedTime
    const f = FORMACIONES[formacion] || FORMACIONES.calma
    const pos = geo.attributes.position.array
    const col = geo.attributes.aColor.array
    const siz = geo.attributes.aSize.array
    agitar.current *= Math.exp(-dt * 1.4)
    const ag = agitar.current
    const base = 1 - Math.exp(-dt * 2.6)
    const extra = extraRef.current
    for (let i = 0; i < N; i++) {
      const a = seeds[i * 3], b = seeds[i * 3 + 1], c = seeds[i * 3 + 2]
      f(i, a, b, c, t, o, extra)
      // cada partícula llega con su propio ritmo: el movimiento se siente orgánico
      const k = base * (0.35 + a * 0.9)
      const j = i * 3
      const rem = ag * ag * 1.6
      const tx = o.x + Math.sin(t * 2.1 + i * 0.37) * rem
      const ty = o.y + Math.cos(t * 1.7 + i * 0.53) * rem
      const tz = o.z + Math.sin(t * 1.3 + i * 0.91) * rem
      pos[j] += (tx - pos[j]) * k
      pos[j + 1] += (ty - pos[j + 1]) * k
      pos[j + 2] += (tz - pos[j + 2]) * k
      const kc = base * 1.4
      col[j] += (o.c[0] - col[j]) * kc
      col[j + 1] += (o.c[1] - col[j + 1]) * kc
      col[j + 2] += (o.c[2] - col[j + 2]) * kc
      siz[i] += (o.s * (0.75 + c * 0.6) - siz[i]) * kc
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.aColor.needsUpdate = true
    geo.attributes.aSize.needsUpdate = true
    // cámara que sigue el puntero, poco, para que las etiquetas sigan alineadas
    const cam = state.camera
    cam.position.x += (state.pointer.x * 0.35 - cam.position.x) * 0.04
    cam.position.y += (state.pointer.y * 0.22 - cam.position.y) * 0.04
    cam.lookAt(cam.position.x * 0.6, cam.position.y * 0.6, 0)
  })

  return <points ref={grupo} geometry={geo} material={mat} frustumCulled={false} />
}

export default function Field({ formacion, extraRef, efectos = true }) {
  return (
    <Canvas
      className="campo"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 10], fov: 45, near: 0.1, far: 60 }}
      gl={{ antialias: false, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => gl.setClearColor('#07080F')}
    >
      <Particulas formacion={formacion} extraRef={extraRef} />
      {efectos && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={1.15} luminanceThreshold={0.08} luminanceSmoothing={0.35} mipmapBlur radius={0.72} />
          <ChromaticAberration offset={[0.0006, 0.0004]} blendFunction={BlendFunction.NORMAL} />
          <Noise opacity={0.045} premultiply />
          <Vignette eskil={false} offset={0.22} darkness={0.78} />
        </EffectComposer>
      )}
    </Canvas>
  )
}

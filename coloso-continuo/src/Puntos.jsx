import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { construir } from './formas.js'

const vert = /* glsl */ `
  attribute vec3 aDesde;
  attribute vec3 aHacia;
  attribute float aSemilla;
  uniform float uMezcla;
  uniform float uTiempo;
  uniform float uTam;
  uniform float uAbrir;
  uniform float uTono;
  uniform float uPulso;
  varying vec3 vColor;
  varying float vF;

  /* El degradado medido del logo: rosa en los pies, azul en la corona. */
  vec3 marca(float h) {
    vec3 pies   = vec3(0.984, 0.475, 0.745);
    vec3 medio  = vec3(0.545, 0.329, 0.886);
    vec3 corona = vec3(0.224, 0.224, 1.000);
    return h < 0.5 ? mix(pies, medio, h * 2.0) : mix(medio, corona, (h - 0.5) * 2.0);
  }

  void main() {
    float d = fract(aSemilla * 7.31) * 0.35;
    float m = clamp((uMezcla - d) / max(1.0 - d, 0.0001), 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);

    vec3 p = mix(aDesde, aHacia, m);

    /* Arco de viaje. En línea recta el cambio de forma se lee como un
       corte y no como una transformación. El pulso lo abre en el corte
       de escena para que la nube estalle y se vuelva a armar. */
    float arco = sin(m * 3.14159) * (0.30 + uPulso * 0.9);
    p.z += arco * (fract(aSemilla * 3.7) - 0.5);
    p.xy += arco * 0.16 * vec2(sin(aSemilla * 21.0), cos(aSemilla * 17.0));
    p.xy += uPulso * 0.42 * vec2(sin(aSemilla * 33.0), cos(aSemilla * 29.0));

    float resp = 1.0 + 0.012 * sin(uTiempo * 0.8 + aSemilla * 6.283);
    p.xy *= resp;
    p.z += 0.03 * sin(uTiempo * 0.55 + aSemilla * 11.0);

    /* Avanzar en el circuito calienta el tono. Vuelve al degradado real
       en los extremos, así la última escena cierra con el logo del
       color que tiene el logo. */
    float h = clamp((p.y + 1.0) * 0.5 - uTono * 0.34, 0.0, 1.0);
    vColor = marca(h);

    vF = uAbrir;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uTam / max(-mv.z, 0.001), 1.1, 15.0);
    gl_Position = projectionMatrix * mv;
  }
`

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vF;
  uniform float uFactor;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    /* smoothstep exige edge0 < edge1. Invertirlos deja el driver Metal
       devolviendo cero, o sea todo transparente. */
    float al = 1.0 - smoothstep(0.28, 0.5, d);
    gl_FragColor = vec4(vColor, al * vF * uFactor);
  }
`

const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

/**
 * Un solo objeto. Las mismas partículas recorren las diez formas.
 * `progreso` es una referencia viva con un número entre 0 y 9: la lee el
 * bucle de dibujo, así mover el objeto no repinta el árbol de React.
 */
export default function Puntos({ progreso, pulso, cantidad = 14000, claro = false }) {
  const geo = useRef()
  const latido = useRef(0)

  const formas = useMemo(() => construir(cantidad), [cantidad])
  const semillas = useMemo(() => {
    const s = new Float32Array(cantidad)
    for (let i = 0; i < cantidad; i++) s[i] = Math.random()
    return s
  }, [cantidad])

  /* Los buffers de arranque van memorizados. Pasarlos como `.slice()`
     dentro de `args` los recrea en cada render: r3f reconstruye el
     bufferAttribute con la forma original y la figura vuelve sola a la
     primera nube. Es la misma trampa de los uniforms, en el atributo. */
  const arranque = useMemo(() => ({
    pos: formas[0].slice(), desde: formas[0].slice(), hacia: formas[1].slice(),
  }), [formas])

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1

  /* Referencia estable. Como objeto literal, r3f lo reemplaza en cada
     render y la mezcla vuelve a cero en cada reemplazo. */
  const u = useRef({
    uMezcla: { value: 0 }, uTiempo: { value: 0 }, uTam: { value: 10.4 * dpr },
    uAbrir: { value: 0 }, uTono: { value: 0 }, uPulso: { value: 0 },
    uFactor: { value: claro ? 0.92 : 0.88 },
  }).current

  useEffect(() => { u.uFactor.value = claro ? 0.92 : 0.88 }, [claro])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const p = Math.min(9, Math.max(0, progreso.current || 0))
    const b = Math.min(8, Math.floor(p))
    const t = p - b
    /* Cada forma se sostiene al entrar y al salir. Sin esa pausa solo
       queda armada un instante y no se alcanza a leer. */
    const objetivo = suave((t - 0.16) / 0.56)

    if (b !== latido.current && geo.current) {
      /* Al cruzar una escena las dos nubes vecinas se reemplazan y la
         mezcla salta sin amortiguar: en el borde las dos parejas ocupan
         la misma posición. Amortiguarlo corre la forma al revés. */
      geo.current.attributes.aDesde.array.set(formas[b])
      geo.current.attributes.aHacia.array.set(formas[b + 1])
      geo.current.attributes.aDesde.needsUpdate = true
      geo.current.attributes.aHacia.needsUpdate = true
      latido.current = b
      u.uMezcla.value = objetivo
    } else {
      u.uMezcla.value = THREE.MathUtils.damp(u.uMezcla.value, objetivo, 16, dt)
    }

    u.uTono.value = THREE.MathUtils.damp(u.uTono.value, Math.sin((p / 9) * Math.PI), 3, dt)
    u.uAbrir.value = THREE.MathUtils.damp(u.uAbrir.value, 1, 1.6, dt)
    u.uPulso.value = THREE.MathUtils.damp(u.uPulso.value, pulso?.current || 0, 5, dt)
    u.uTiempo.value += dt
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[arranque.pos, 3]} />
        <bufferAttribute attach="attributes-aDesde" args={[arranque.desde, 3]} />
        <bufferAttribute attach="attributes-aHacia" args={[arranque.hacia, 3]} />
        <bufferAttribute attach="attributes-aSemilla" args={[semillas, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vert} fragmentShader={frag} uniforms={u}
        transparent depthWrite={false}
        blending={claro ? THREE.NormalBlending : THREE.AdditiveBlending}
      />
    </points>
  )
}

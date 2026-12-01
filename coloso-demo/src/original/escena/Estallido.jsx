import { useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../store.js'
import { formaLogo, coloresDe, construir, formaDispersa } from './formas.js'

const vert = /* glsl */ `
  attribute vec3 aDesde;
  attribute vec3 aHacia;
  attribute vec3 aColor;
  attribute float aSemilla;
  uniform float uMezcla;   // 0 = aDesde, 1 = aHacia
  uniform float uTiempo;
  uniform float uTam;
  uniform float uAbrir;    // ensamblado inicial
  uniform float uImpulso;
  varying vec3 vColor;
  varying float vF;

  void main() {
    float d = fract(aSemilla * 7.31) * 0.35;
    float m = clamp((uMezcla - d) / max(1.0 - d, 0.0001), 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);

    vec3 p = mix(aDesde, aHacia, m);

    // Arco al viajar: las partículas no van en línea recta
    float arco = sin(m * 3.14159) * 0.34;
    p.z += arco * (fract(aSemilla * 3.7) - 0.5);
    p.xy += arco * 0.18 * vec2(
      sin(aSemilla * 21.0), cos(aSemilla * 17.0)
    );

    float resp = 1.0 + 0.014 * sin(uTiempo * 0.85 + aSemilla * 6.283);
    p.xy *= resp;
    p *= 1.0 + uImpulso * 0.08;
    p.z += uImpulso * sin(aSemilla * 25.0) * 0.18;
    p.z += 0.035 * sin(uTiempo * 0.6 + aSemilla * 11.0);

    vColor = aColor;
    vF = uAbrir;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uTam / max(-mv.z, 0.001), 1.2, 13.0);
    gl_Position = projectionMatrix * mv;
  }
`

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vF;
  uniform float uOpacidad;
  uniform float uClaro;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    // smoothstep exige edge0 < edge1. Invertirlos es comportamiento
    // indefinido y algunos drivers devuelven 0, o sea todo transparente.
    float a = 1.0 - smoothstep(0.30, 0.5, d);
    // La suma aditiva satura rápido con 14.000 puntos superpuestos.
    // El factor mantiene el degradado legible en vez de quemarlo a blanco.
    vec3 pigmento = vColor * vec3(0.76, 0.70, 0.87);
    vec3 color = mix(vColor * 1.15, pigmento, uClaro);
    gl_FragColor = vec4(color, a * uOpacidad * vF * mix(0.60, 0.82, uClaro));
  }
`

export default function Estallido({ forma = 'logo', cantidad = 14000, opacidad = 1, reduced = false, pulse = 0 }) {
  const claro = useStore(s => s.tema === 'claro')
  const geo = useRef()
  const mat = useRef()
  const mezcla = useRef(0)   // 0 = disperso, arranca ensamblando
  const abrir = useRef(0)
  const formaActual = useRef(forma)
  const impulso = useRef(0)
  useEffect(() => { impulso.current = pulse ? 1 : 0 }, [pulse])

  const { posLogo, colores, semillas } = useMemo(() => {
    const posLogo = formaLogo(cantidad)
    const colores = coloresDe(posLogo, cantidad)
    const semillas = new Float32Array(cantidad)
    for (let i = 0; i < cantidad; i++) semillas[i] = Math.random()
    return { posLogo, colores, semillas }
  }, [cantidad])

  /* Buffers vivos: aDesde y aHacia se reescriben en cada cambio.
     El destino inicial es la forma que pida la sección de arranque, no
     el logo. Entrar directo a /circuito con el logo como destino dejaba
     la escena mostrando la figura equivocada: el efecto de abajo se
     salta el trabajo cuando `forma` no cambió, y al montar nunca
     cambia. `forma` queda fuera de las dependencias a propósito. El
     efecto se encarga de los cambios y este cálculo solo corre al
     montar. */
  const buffers = useMemo(() => ({
    desde: formaDispersa(cantidad),
    hacia: construir(forma, cantidad),
  }), [cantidad])

  useEffect(() => {
    if (!geo.current || forma === formaActual.current) return
    const g = geo.current
    const aD = g.attributes.aDesde
    const aH = g.attributes.aHacia
    const m = mezcla.current

    // Congela la posición interpolada de este instante como nuevo origen
    for (let i = 0; i < aD.count * 3; i++) {
      aD.array[i] = aD.array[i] + (aH.array[i] - aD.array[i]) * m
    }
    const nueva = construir(forma, cantidad)
    aH.array.set(nueva)
    aD.needsUpdate = true
    aH.needsUpdate = true
    mezcla.current = 0
    formaActual.current = forma
  }, [forma, cantidad])


  useFrame((_, dt) => {
    const paso = Math.min(dt, 0.05)
    mezcla.current = reduced ? 1 : THREE.MathUtils.damp(mezcla.current, 1, 2.6, paso)
    abrir.current = reduced ? 1 : THREE.MathUtils.damp(abrir.current, 1, 1.4, paso)
    uniformes.uMezcla.value = mezcla.current
    uniformes.uClaro.value = claro ? 1 : 0
    uniformes.uAbrir.value = abrir.current
    uniformes.uTiempo.value += reduced ? 0 : paso
    impulso.current = THREE.MathUtils.damp(impulso.current, 0, 2.4, paso)
    uniformes.uImpulso.value = reduced ? 0 : impulso.current
    uniformes.uOpacidad.value = THREE.MathUtils.damp(
      uniformes.uOpacidad.value, opacidad, 4, paso
    )
  })

  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1

  /* Referencia estable. Pasar `uniforms` como objeto literal hace que r3f
     lo reemplace en cada render, y AdaptiveDpr provoca varios: cada
     reemplazo devolvía uMezcla a 0 y la figura nunca se ensamblaba. */
  const uniformes = useRef({
    uMezcla:   { value: 0 },
    uClaro: { value: claro ? 1 : 0 },
    uImpulso: { value: 0 },
    uTiempo:   { value: 0 },
    uTam:      { value: 10.5 * dpr },
    uAbrir:    { value: 0 },
    uOpacidad: { value: 0 },
  }).current

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[posLogo, 3]} />
        <bufferAttribute attach="attributes-aDesde" args={[buffers.desde, 3]} />
        <bufferAttribute attach="attributes-aHacia" args={[buffers.hacia, 3]} />
        <bufferAttribute attach="attributes-aColor" args={[colores, 3]} />
        <bufferAttribute attach="attributes-aSemilla" args={[semillas, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        transparent
        depthWrite={false}
        blending={claro ? THREE.NormalBlending : THREE.AdditiveBlending}
        uniforms={uniformes}
      />
    </points>
  )
}

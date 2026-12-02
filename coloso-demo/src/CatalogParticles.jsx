import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { formaLogo, coloresDe } from './original/escena/formas.js';

// The same measured logo geometry as the presentation, travelling into runway ribbons.
export default function CatalogParticles({
  pointer,
  signal,
  stamp = 0,
  runway = false,
  active = true,
  reduced = false,
}) {
  const host = useRef(null),
    pulse = useRef(1),
    activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    pulse.current = 1;
  }, [stamp]);
  useEffect(() => {
    const node = host.current;
    let renderer,
      frame,
      visible = false,
      elapsed = 0,
      previous = 0;
    const count = innerWidth < 650 ? 2200 : 5200;
    const logo = formaLogo(count),
      colors = coloresDe(logo, count);
    const seeds = Float32Array.from({ length: count }, (_, i) => (i * 0.61803398875) % 1);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(logo, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
    const uniforms = {
      time: { value: 0 },
      spread: { value: 0 },
      pulse: { value: 0 },
      aspect: { value: 1 },
      dark: { value: runway ? 1 : 0 },
      pointer: { value: new THREE.Vector2() },
      tint: { value: new THREE.Color('#8b7cff') },
      energy: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: runway ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms,
      vertexShader: `attribute vec3 aColor; attribute float seed; varying vec3 color; varying float alpha;
      uniform float time, spread, pulse, aspect, dark, energy; uniform vec2 pointer; uniform vec3 tint;
      void main(){
        float a=seed*6.283185+time*.16;
        float band=mod(floor(seed*997.),3.);
        vec3 ribbon=vec3(sin(a)*(1.75+band*.19),cos(a*2.+band)*.32-.65+band*.56,cos(a)*1.1);
        ribbon.x*=mix(1.,aspect*.84,dark);
        ribbon.y+=sin(a*3.+time*.22)*.12;
        ribbon+=vec3(sin(seed*713.),cos(seed*517.),sin(seed*211.))*(.05+energy*.22+pulse*.2);
        vec3 logo=position*mix(1.7,1.25,dark); logo.x+=dark*(seed<.5?-1.:1.)*aspect*1.38;
        float staying=step(.84,seed)*dark;
        vec3 p=mix(logo,ribbon,spread*(1.-staying));
        p.xy+=vec2(sin(seed*15.),cos(seed*23.))*pulse*.42;
        vec2 delta=p.xy-pointer*vec2(aspect*2.2,2.2);
        p.xy+=normalize(delta+vec2(.001))*.2*exp(-dot(delta,delta)*2.5);
        p.z+=sin(seed*37.+time*.4)*.08;
        color=mix(aColor,tint,dark*.58); alpha=mix(.7,.85,dark);
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((8.+seed*7.+energy*5.)/-mv.z,1.,5.);
      }`,
      fragmentShader: `varying vec3 color; varying float alpha; uniform float dark;
        void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.1,.5,d))*alpha;gl_FragColor=vec4(color*mix(.8,1.15,dark),a);}`,
    });
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
    camera.position.z = 5.8;
    scene.add(new THREE.Points(geometry, material));
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      geometry.dispose();
      material.dispose();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    node.appendChild(renderer.domElement);
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      uniforms.aspect.value = camera.aspect;
      if (reduced) renderer.render(scene, camera);
    });
    resize.observe(node);
    const draw = (now) => {
      frame = 0;
      if (!visible || document.hidden || !activeRef.current) return;
      const dt = Math.min((now - (previous || now)) / 1000, 0.04);
      previous = now;
      const running = !reduced && (!runway || signal.current.playing);
      if (running) elapsed += dt;
      uniforms.time.value = elapsed;
      uniforms.spread.value = reduced
        ? 0.85
        : THREE.MathUtils.damp(uniforms.spread.value, elapsed > 1.1 ? 1 : 0, 2, dt);
      pulse.current = THREE.MathUtils.damp(pulse.current, 0, 3, dt);
      uniforms.pulse.value = reduced ? 0 : pulse.current;
      uniforms.pointer.value.lerp(reduced ? new THREE.Vector2() : pointer.current, 0.08);
      if (signal.current.color) uniforms.tint.value.lerp(new THREE.Color(signal.current.color), 0.04);
      uniforms.energy.value = reduced
        ? 0
        : THREE.MathUtils.damp(uniforms.energy.value, signal.current.energy || 0, 3, dt);
      renderer.render(scene, camera);
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    const resume = () => {
      if (!frame && visible && !document.hidden && activeRef.current) {
        previous = 0;
        frame = requestAnimationFrame(draw);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(node);
    document.addEventListener('visibilitychange', resume);
    node.addEventListener('pointerenter', resume);
    const restore = () => resume();
    window.addEventListener('catalog-stage-resume', restore);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('catalog-stage-resume', restore);
      node.removeEventListener('pointerenter', resume);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [runway, reduced, pointer, signal]);
  useEffect(() => {
    if (active) window.dispatchEvent(new Event('catalog-stage-resume'));
  }, [active]);
  return <div className="catalog-particles" ref={host} aria-hidden="true" />;
}

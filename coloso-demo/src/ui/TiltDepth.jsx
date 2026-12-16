import { useEffect } from 'react';

// Profundidad de tarjeta: la tarjeta se inclina hacia el puntero, su canto (grosor) se corre al lado
// contrario, la sombra viaja y un brillo sigue al mouse. Idea tomada de «Card Tilt Depth» (1haim, MIT),
// reescrita sin WebGL ni Tailwind: un solo oyente para toda la ventana que solo escribe variables CSS
// (--tz-*) en la tarjeta bajo el puntero. El grosor, el bisel y el brillo se dibujan en taller.css.
// Solo con mouse: en pantallas táctiles y con prefers-reduced-motion no hay inclinación.
const CARDS = '.adm-tile, .priority-orders button, .work-warehouse .reference-tabs button';
const TILT = 7; // grados máximos en el borde de la tarjeta
const SMOOTH = 0.14; // segundos para alcanzar al puntero
const DEPTH = 0.8; // px que se corre cada capa del canto por unidad de inclinación
const TRAVEL = 12; // px que viaja la sombra con la inclinación máxima

const clamp = (v) => Math.max(-1, Math.min(1, v));

export default function TiltDepth() {
  useEffect(() => {
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = new Map(); // tarjeta → estado (destino y valor actual)
    let active = null,
      raf = 0,
      last = 0;

    const release = (el) => {
      cards.delete(el);
      delete el.dataset.tilting;
      for (const p of [
        '--tz-rx',
        '--tz-ry',
        '--tz-ex',
        '--tz-ey',
        '--tz-sx',
        '--tz-sy',
        '--tz-mx',
        '--tz-my',
        '--tz-on',
      ])
        el.style.removeProperty(p);
    };
    const releaseAll = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      active = null;
      for (const el of [...cards.keys()]) release(el);
    };

    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = 1 - Math.exp(-dt / SMOOTH);
      let moving = false;
      for (const [el, c] of cards) {
        c.x += (c.tx - c.x) * k;
        c.y += (c.ty - c.y) * k;
        c.on += (c.ton - c.on) * k;
        c.mx += (c.tmx - c.mx) * k;
        c.my += (c.tmy - c.my) * k;
        const drift = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) + Math.abs(c.ton - c.on);
        if (!c.ton && drift < 0.004) {
          release(el);
          continue;
        }
        if (drift > 0.001 || Math.abs(c.tmx - c.mx) > 0.1 || Math.abs(c.tmy - c.my) > 0.1) moving = true;
        const s = el.style;
        // x: giro sobre el eje X (arriba/abajo); y: giro sobre el eje Y (izquierda/derecha).
        s.setProperty('--tz-rx', `${(c.x * TILT).toFixed(2)}deg`);
        s.setProperty('--tz-ry', `${(c.y * TILT).toFixed(2)}deg`);
        // El canto asoma del lado que se aleja; un poco hacia abajo siempre, por el peso.
        s.setProperty('--tz-ex', `${(-c.y * DEPTH).toFixed(2)}px`);
        s.setProperty('--tz-ey', `${(1 + c.x * DEPTH).toFixed(2)}px`);
        s.setProperty('--tz-sx', `${(-c.y * TRAVEL).toFixed(1)}px`);
        s.setProperty('--tz-sy', `${(c.x * TRAVEL).toFixed(1)}px`);
        s.setProperty('--tz-mx', `${c.mx.toFixed(1)}%`);
        s.setProperty('--tz-my', `${c.my.toFixed(1)}%`);
        s.setProperty('--tz-on', c.on.toFixed(3));
      }
      // Solo se dibuja mientras algo se mueve; con el puntero quieto el bucle se detiene.
      if (moving) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const settle = () => {
      if (active) {
        const c = cards.get(active);
        if (c) c.tx = c.ty = c.ton = 0;
      }
      active = null;
      wake();
    };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse' || !mouse.matches || still.matches) return;
      const el = e.target instanceof Element ? e.target.closest(CARDS) : null;
      if (!el || !el.closest('.work-app')) return settle();
      if (el !== active) settle();
      active = el;
      const b = el.getBoundingClientRect();
      const nx = ((e.clientX - b.left) / b.width) * 2 - 1;
      const ny = ((e.clientY - b.top) / b.height) * 2 - 1;
      let c = cards.get(el);
      if (!c) {
        c = { x: 0, y: 0, on: 0, mx: 50, my: 50 };
        cards.set(el, c);
        el.dataset.tilting = '';
      }
      Object.assign(c, {
        tx: clamp(-ny),
        ty: clamp(nx),
        ton: 1,
        tmx: (nx + 1) * 50,
        tmy: (ny + 1) * 50,
      });
      wake();
    };
    const onOut = (e) => {
      if (!e.relatedTarget) settle(); // el puntero salió de la ventana
    };
    const onPreference = () => {
      if (!mouse.matches || still.matches) releaseAll();
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('blur', settle);
    mouse.addEventListener('change', onPreference);
    still.addEventListener('change', onPreference);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('blur', settle);
      mouse.removeEventListener('change', onPreference);
      still.removeEventListener('change', onPreference);
      releaseAll();
    };
  }, []);
  return null;
}

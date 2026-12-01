import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Menu, ArrowRight } from 'lucide-react';
import { Brand, Modal } from './ui.jsx';
import { chapters } from './content.js';
import { Proposal } from './Proposal.jsx';
import Demo from './Demo.jsx';

function getRoute() { const parts = location.hash.replace(/^#\/?/, '').split('/'); return { mode: parts[0] === 'demo' ? 'demo' : 'propuesta', page: parts[1] || (parts[0] === 'demo' ? 'overview' : 'inicio') }; }
export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [menu, setMenu] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const lastChapter = useRef(route.mode === 'propuesta' ? route.page : 'inicio');
  const menuButton = useRef(null);
  function go(id) { location.hash = `/propuesta/${id}`; setMenu(false); }
  useEffect(() => {
    function onRoute() { const next = getRoute(); setRoute(next); if (next.mode === 'propuesta') lastChapter.current = next.page; window.scrollTo({ top: 0 }); }
    function onFull() { setFullscreen(!!document.fullscreenElement); }
    window.addEventListener('hashchange', onRoute); document.addEventListener('fullscreenchange', onFull);
    return () => { window.removeEventListener('hashchange', onRoute); document.removeEventListener('fullscreenchange', onFull); };
  }, []);
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') { setMenu(false); return; }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document.querySelector('[role="dialog"]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setMenu(true); return; }
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
      if (route.mode === 'propuesta' && ['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); const i = Math.max(0, chapters.findIndex(c => c[0] === route.page)); const next = Math.max(0, Math.min(chapters.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1))); go(chapters[next][0]); }
    }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [route]);
  useEffect(() => {
    function trap(e) { const dialog = document.querySelector('[role="dialog"]'); if (!dialog || e.key !== 'Tab') return; const nodes = [...dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), a, select, [tabindex="0"]')]; const first = nodes[0], last = nodes[nodes.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); } }
    document.addEventListener('keydown', trap); return () => document.removeEventListener('keydown', trap);
  }, []);
  async function toggleFullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { /* Fullscreen can be unavailable in embedded browsers. */ } }
  return <><a className="skip-link" href="#main">Saltar al contenido</a><header className={`app-header ${route.mode === 'demo' ? 'demo-header' : ''}`}><Brand /><nav className="mode-switch" aria-label="Modo"><button className={route.mode === 'propuesta' ? 'active' : ''} onClick={() => go(lastChapter.current)}>La propuesta</button><button className={route.mode === 'demo' ? 'active' : ''} onClick={() => { location.hash = '/demo/overview'; }}>El sistema <span className="demo-pill">DEMO</span></button></nav><div className="header-tools"><span className="edition-label">CONSTRUIYE LA SIGUIENTE ETAPA</span><button className="icon-button" aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'} title="Pantalla completa · F" onClick={toggleFullscreen}>{fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button><button ref={menuButton} className="icon-button" aria-label="Índice de la propuesta" title="Índice · ⌘K" onClick={() => setMenu(true)}><Menu size={20} /></button></div></header>{route.mode === 'demo' ? <Demo view={route.page} /> : <Proposal chapter={route.page} go={go} />}{menu && <Modal title="Explora la propuesta" onClose={() => { setMenu(false); menuButton.current?.focus(); }}><nav className="index-menu">{chapters.map(([id, title], i) => <button key={id} onClick={() => go(id)}><span>{String(i + 1).padStart(2, '0')}</span>{title}<ArrowRight size={16} /></button>)}</nav><button className="button primary" onClick={() => { setMenu(false); location.hash = '/demo/overview'; }}>Abrir la demo <ArrowRight size={17} /></button></Modal>}</>;
}

import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Maximize2, Sun, Moon, Search, X, Volume2, VolumeX } from 'lucide-react';
import Scene from './Scene.jsx';
import Cinema, { layers } from './Cinema.jsx';
import Demo from './Demo.jsx';
import { useStore } from './store.js';
import ParticleTransition from './ParticleTransition.jsx';
import { bindButtonSounds, playSound } from './sound.js';
import Nucleo from './original/componentes/Nucleo.jsx';
import icon from './assets/ck-icon.png';

function Palette({ open, onOpenChange }) {
  const [query, setQuery] = useState(''), [selected, setSelected] = useState(0);
  const navigate = useNavigate();
  const items = [...layers.map(l => ({ title: l.title, path: `/propuesta/${l.id}`, label: 'PROPUESTA' })), ...[['overview', 'Resumen comercial'], ['inbox', 'Conversaciones'], ['catalog', 'Catálogo mayorista'], ['orders', 'Pedidos'], ['logistics', 'Despachos'], ['retention', 'Recompra'], ['management', 'Equipo y catálogo'], ['integrations', 'Integraciones'], ['operations', 'Operación interna'], ['reports', 'Resultados'], ['flow', 'Flujo completo']].map(([id, title]) => ({ title, path: `/demo/${id}`, label: 'DEMO' }))].filter(l => l.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  useEffect(() => { if (open) { setQuery(''); setSelected(0); } }, [open]);
  const choose = item => { if (item) { navigate(item.path); onOpenChange(false); } };
  return <Dialog.Root open={open} onOpenChange={onOpenChange}><Dialog.Portal><Dialog.Overlay className="command-overlay" /><Dialog.Content className="command-panel" onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(i => Math.min(i + 1, items.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(i => Math.max(0, i - 1)); } if (e.key === 'Enter') { e.preventDefault(); choose(items[selected]); } }}><Dialog.Title>Explora Crazy Kids Conectado</Dialog.Title><Dialog.Description>Busca una capa de la propuesta o un módulo del sistema.</Dialog.Description><div className="command-search"><Search size={20} /><input aria-label="Buscar capa o módulo" value={query} onChange={e => { setQuery(e.target.value); setSelected(0); }} placeholder="Escribe a dónde quieres ir" /><Dialog.Close aria-label="Cerrar búsqueda"><X size={19} /></Dialog.Close></div><div className="command-results">{items.map((item, i) => <button key={item.path} className={i === selected ? 'selected' : ''} onMouseEnter={() => setSelected(i)} onClick={() => choose(item)}><span>{item.label}</span>{item.title}<ArrowUpRight size={15} /></button>)}{!items.length && <p>Ninguna sección coincide. Ajusta la búsqueda.</p>}</div><footer>↑ ↓ Selecciona <span>Enter Abre</span><span>Esc Cierra</span></footer></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export default function App() {
  const loc = useLocation(), nav = useNavigate();
  const opsRole = useStore(s=>s.opsRole);
  const sound = useStore(s => s.sound), toggleSound = useStore(s => s.toggleSound);
  useEffect(bindButtonSounds, []);
  const demo = loc.pathname.startsWith('/demo'), page = loc.pathname.split('/')[2] || (demo ? 'overview' : 'inicio');
  useEffect(()=>{if(demo && page!=='operations' && ['sales','admin','warehouse','direction','store'].includes(opsRole))nav(`/demo/operations/${opsRole}`,{replace:true});},[demo,page,opsRole,nav]);
  const idx = Math.max(0, layers.findIndex(l => l.id === page));
  const [palette, setPalette] = useState(false), lastChapter = useRef('inicio');
  const tema = useStore(s => s.tema), toggleTheme = useStore(s => s.alternarTema), setSection = useStore(s => s.setSeccion);
  const scene = useStore(s => s.scene), setScene = useStore(s => s.setScene), pulse = useStore(s => s.scenePulse);
  const sceneByDemo = { overview: 'logo', inbox: 'canal', catalog: 'piezas', orders: 'embudo', logistics: 'orbita', retention: 'orbita', reports: 'embudo', management: 'piezas', integrations: 'red' };
  useEffect(() => { document.documentElement.dataset.tema = tema; document.documentElement.dataset.mode = demo ? 'demo' : 'cinema'; }, [tema, demo]);
  useEffect(() => { window.scrollTo(0, 0); if (!demo) { setSection(idx); lastChapter.current = layers[idx].id; } setScene(demo ? sceneByDemo[page] || 'logo' : layers[idx].shape); }, [loc.pathname]);
  async function fullscreen() { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch {} }
  useEffect(() => {
    const key = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { if(page==='operations')return; e.preventDefault(); setPalette(p => !p); return; }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || document.querySelector('[role="dialog"]')) return;
      if (e.key.toLowerCase() === 'f') fullscreen();
      if (e.key.toLowerCase() === 't') toggleTheme();
      if (!demo && ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(e.key)) { e.preventDefault(); const next = Math.max(0, Math.min(layers.length - 1, idx + (['ArrowRight', 'PageDown'].includes(e.key) ? 1 : -1))); nav(`/propuesta/${layers[next].id}`); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [demo, idx, nav, page]);
  return <MotionConfig reducedMotion="user"><Tooltip.Provider delayDuration={150}>{!demo && <><Scene shape={scene} demo={false} cover={idx === 0} pulse={pulse} /><div className="cinema-noise" aria-hidden="true" /></>}<a className="skip-link" href="#" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Saltar al contenido</a>{!demo && <header className="experience-header"><a href="#/propuesta/inicio" className="experience-brand"><img src={icon} alt="Crazy Kids" /><div>crazy kids<span>CONECTADO</span></div></a><nav className="experience-modes" aria-label="Modo">{[['La propuesta', !demo], ['El sistema', demo]].map(([name, active], i) => <button key={name} className={active ? 'active' : ''} onClick={() => nav(i ? '/demo/inbox' : `/propuesta/${lastChapter.current}`)}>{active && <motion.i layoutId="experience-mode" transition={{ type: 'spring', stiffness: 320, damping: 32 }} />}{name}{i === 1 && <small>DEMO</small>}</button>)}</nav><div className="experience-tools"><button data-sound="off" aria-label={sound ? "Silenciar sonidos" : "Activar sonidos"} aria-pressed={sound} title={sound ? "Sonidos activados" : "Sonidos desactivados"} onClick={() => { toggleSound(); if (!sound) playSound(); }}>{sound ? <Volume2 size={17}/> : <VolumeX size={17}/>}</button><Tooltip.Root><Tooltip.Trigger asChild><button aria-label="Cambiar tema" onClick={toggleTheme}>{tema === 'oscuro' ? <Sun size={17} /> : <Moon size={17} />}</button></Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="spectral-tooltip">Alterna claro y oscuro · T</Tooltip.Content></Tooltip.Portal></Tooltip.Root><button aria-label="Pantalla completa" onClick={fullscreen}><Maximize2 size={17} /></button><button aria-label="Buscar capas y módulos" onClick={() => setPalette(true)}><Search size={17} /><kbd>⌘K</kbd></button></div></header>}{!demo && <Nucleo indice={idx} />}<ParticleTransition stamp={loc.pathname} demo={demo} light={demo || tema === "claro"} />{demo ? <div className="spectral-demo"><Demo view={opsRole && page!=='operations'?'operations':page} onSearch={() => setPalette(true)} /></div> : <AnimatePresence mode="wait"><motion.div key={page} className="cinema-route" initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }} transition={{ duration: .5, delay: .15, ease: [.16, 1, .3, 1] }}><Cinema page={page} index={idx} /></motion.div></AnimatePresence>}<Palette open={page!=='operations' && palette} onOpenChange={setPalette} /></Tooltip.Provider></MotionConfig>;
}

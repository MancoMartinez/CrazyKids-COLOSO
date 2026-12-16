import React, { useEffect, useState, useRef } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Search, X } from 'lucide-react';
import Demo from './Demo.jsx';
import { useStore } from './store.js';
import ParticleTransition from './ParticleTransition.jsx';
import { bindButtonSounds } from './sound.js';

function Palette({ open, onOpenChange }) {
  const [query, setQuery] = useState(''),
    [selected, setSelected] = useState(0);
  const navigate = useNavigate();
  const items = [
    ...[
      ['overview', 'Resumen comercial'],
      ['inbox', 'Conversaciones'],
      ['catalog', 'Catálogo mayorista'],
      ['orders', 'Pedidos'],
      ['logistics', 'Despachos'],
      ['retention', 'Recompra'],
      ['management', 'Equipo y catálogo'],
      ['integrations', 'Integraciones'],
      ['operations', 'Operación interna'],
      ['reports', 'Resultados'],
      ['flow', 'Flujo completo'],
    ].map(([id, title]) => ({ title, path: `/demo/${id}`, label: 'DEMO' })),
  ].filter((l) => l.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
    }
  }, [open]);
  const choose = (item) => {
    if (item) {
      navigate(item.path);
      onOpenChange(false);
    }
  };
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="command-overlay" />
        <Dialog.Content
          className="command-panel"
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSelected((i) => Math.min(i + 1, items.length - 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSelected((i) => Math.max(0, i - 1));
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              choose(items[selected]);
            }
          }}
        >
          <Dialog.Title>Explora COLOSO</Dialog.Title>
          <Dialog.Description>Busca un módulo del sistema.</Dialog.Description>
          <div className="command-search">
            <Search size={20} />
            <input
              aria-label="Buscar módulo"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(0);
              }}
              placeholder="Escribe a dónde quieres ir"
            />
            <Dialog.Close aria-label="Cerrar búsqueda">
              <X size={19} />
            </Dialog.Close>
          </div>
          <div className="command-results">
            {items.map((item, i) => (
              <button
                key={item.path}
                className={i === selected ? 'selected' : ''}
                onMouseEnter={() => setSelected(i)}
                onClick={() => choose(item)}
              >
                <span>{item.label}</span>
                {item.title}
                <ArrowUpRight size={15} />
              </button>
            ))}
            {!items.length && <p>Ninguna sección coincide. Ajusta la búsqueda.</p>}
          </div>
          <footer>
            ↑ ↓ Selecciona <span>Enter Abre</span>
            <span>Esc Cierra</span>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
// La propuesta «Crazy Kids Conectado» se retiró el 2 de diciembre de 2026: toda ruta fuera de /demo abre COLOSO.
export default function App() {
  const loc = useLocation(),
    nav = useNavigate();
  const opsRole = useStore((s) => s.opsRole);
  useEffect(bindButtonSounds, []);
  const demo = loc.pathname.startsWith('/demo'),
    page = loc.pathname.split('/')[2] || 'overview';
  useEffect(() => {
    if (
      demo &&
      page !== 'operations' &&
      ['sales', 'admin', 'warehouse', 'direction', 'store', 'storeadmin', 'design'].includes(opsRole)
    )
      nav(`/demo/operations/${opsRole}`, { replace: true });
  }, [demo, page, opsRole, nav]);
  const [palette, setPalette] = useState(false);
  const tema = useStore((s) => s.tema),
    toggleTheme = useStore((s) => s.alternarTema);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.documentElement.dataset.mode = 'demo';
  }, [tema]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {}
  }
  useEffect(() => {
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (page === 'operations') return;
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || document.querySelector('[role="dialog"]'))
        return;
      if (e.key.toLowerCase() === 'f') fullscreen();
      if (e.key.toLowerCase() === 't') toggleTheme();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [page]);
  if (!demo) return <Navigate to="/demo/operations" replace />;
  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={150}>
        <a
          className="skip-link"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('main')?.focus();
          }}
        >
          Saltar al contenido
        </a>
        {page !== 'operations' && <ParticleTransition stamp={loc.pathname} demo light />}
        <div className="spectral-demo">
          <Demo view={opsRole && page !== 'operations' ? 'operations' : page} onSearch={() => setPalette(true)} />
        </div>
        <Palette open={page !== 'operations' && palette} onOpenChange={setPalette} />
      </Tooltip.Provider>
    </MotionConfig>
  );
}

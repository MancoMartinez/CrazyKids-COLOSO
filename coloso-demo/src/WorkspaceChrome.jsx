import { ArrowLeft, Search, Play, Volume2, VolumeX, RotateCcw, Menu, CircleHelp } from 'lucide-react';
import { useStore } from './store.js';
import { playSound } from './sound.js';
import icon from './assets/ck-icon.png';
import CrazyLogo from './ui/CrazyLogo.jsx';

export function WorkspaceHeader({ onSearch, onReset, onMenu, menu }) {
  const sound = useStore((s) => s.sound),
    toggle = useStore((s) => s.toggleSound),
    owner = useStore((s) => s.demo.owner);
  return (
    <header className="workspace-header">
      <button className="mobile-nav-toggle" aria-label="Abrir navegación" aria-expanded={menu} onClick={onMenu}>
        <Menu size={22} />
      </button>
      <a className="workspace-wordmark" href="#/demo/inbox" aria-label="Crazy Kids · Espacio comercial">
        <CrazyLogo variant="horizontal" tagline={false} tone="blue" height={38} />
      </a>
      <span className="workspace-subtitle">Espacio comercial</span>
      <button className="workspace-search" aria-label="Buscar capas y módulos" onClick={onSearch}>
        <Search size={18} />
        <span>Buscar módulo o sección…</span>
        <kbd>⌘ K</kbd>
      </button>
      <a className="workspace-flow-link" href="#/demo/flow">
        <Play size={16} />
        Ver flujo
      </a>
      <a className="workspace-flow-link" href="#/demo/operations/mapa">
        Mapa del proceso
      </a>
      <a className="workspace-flow-link" href="#/demo/operations">
        Operación interna
      </a>
      <button
        className="workspace-icon"
        data-sound="off"
        aria-label={sound ? 'Silenciar sonidos' : 'Activar sonidos'}
        aria-pressed={sound}
        onClick={() => {
          toggle();
          if (!sound) playSound();
        }}
      >
        {sound ? <Volume2 size={21} /> : <VolumeX size={21} />}
      </button>
      <button className="workspace-reset" aria-label="Reiniciar demo" onClick={onReset}>
        <RotateCcw size={20} />
        <span>Reiniciar</span>
      </button>
      <div className="workspace-owner">
        <span className="workspace-avatar-initial">
          {owner
            .split(' ')
            .map((s) => s[0])
            .join('')}
        </span>
        <span>
          <strong>{owner}</strong>
          <small>Demo local</small>
        </span>
      </div>
    </header>
  );
}
export function WorkspaceRail({ views, view, menu, onNavigate, onHelp }) {
  return (
    <aside className={`demo-sidebar ${menu ? 'is-open' : ''}`}>
      <a className="rail-brand" href="#/propuesta/inicio" aria-label="Volver a la propuesta">
        <img src={icon} alt="Crazy Kids" />
      </a>
      <nav aria-label="Módulos de la demo">
        {views.map(([id, name, Icon]) => (
          <button
            key={id}
            title={name}
            aria-label={name}
            aria-current={view === id ? 'page' : undefined}
            className={view === id ? 'active' : ''}
            onClick={() => onNavigate(id)}
          >
            <Icon size={23} strokeWidth={1.7} />
            <span>{name}</span>
          </button>
        ))}
      </nav>
      <div className="rail-bottom">
        <a href="#/propuesta/inicio" title="Volver a la propuesta">
          <ArrowLeft size={21} />
          <span>Propuesta</span>
        </a>
        <button aria-label="Cómo usar la demo" onClick={onHelp}>
          <CircleHelp size={23} />
          <span>Ayuda</span>
        </button>
      </div>
    </aside>
  );
}

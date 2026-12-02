import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { Play, Pause, X, RotateCcw } from 'lucide-react';
import CatalogParticles from './CatalogParticles.jsx';
import { frameAtmosphere, runwayChapters } from './runwayMotion.js';
import film from './assets/focus/film.mp4';
import poster from './assets/focus/front.jpg';
import icon from './assets/ck-icon.png';

const clock = (t) =>
  `0:${Math.floor(t || 0)
    .toString()
    .padStart(2, '0')}`;
export default function RunwayFilm({ onOpenChange }) {
  const dialog = useRef(null),
    video = useRef(null),
    scene = useRef(null);
  const reduced = useReducedMotion(),
    pointer = useRef({ x: 0, y: 0 });
  const signal = useRef({ playing: false, color: '#9b83ff', energy: 0 });
  const [open, setOpen] = useState(false),
    [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0),
    [duration, setDuration] = useState(30.36),
    [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  const chapter = runwayChapters.filter((c) => c.at <= time).at(-1);
  const play = () => {
    setError('');
    const element = video.current;
    element.play().catch((e) => {
      if (e.name !== 'AbortError') setError('No se pudo iniciar. Pulsa Reproducir para intentarlo otra vez.');
    });
  };
  const close = () => {
    video.current.pause();
    dialog.current.close();
    setOpen(false);
    onOpenChange(false);
  };
  const launch = () => {
    dialog.current.showModal();
    setOpen(true);
    onOpenChange(true);
    play();
  };
  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const hidden = () => {
      if (document.hidden) video.current?.pause();
    };
    document.addEventListener('visibilitychange', hidden);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const sampler = document.createElement('canvas');
    sampler.width = 24;
    sampler.height = 40;
    const ctx = sampler.getContext('2d', { willReadFrequently: true });
    let previous,
      failed = false;
    const timer = setInterval(() => {
      const v = video.current;
      if (!ctx || failed || v.paused || v.readyState < 2 || document.hidden) return;
      try {
        ctx.drawImage(v, 0, 0, 24, 40);
        const pixels = ctx.getImageData(0, 0, 24, 40).data;
        const atmosphere = frameAtmosphere(pixels, previous);
        previous = pixels;
        Object.assign(signal.current, atmosphere);
        if (!reduced) scene.current?.style.setProperty('--film-color', atmosphere.color);
      } catch {
        failed = true;
      }
    }, 180);
    return () => clearInterval(timer);
  }, [open, reduced]);
  const update = () => {
    setTime(video.current.currentTime);
    signal.current.playing = !video.current.paused;
  };
  const move = (e) => {
    if (reduced || e.pointerType === 'touch') return;
    const box = scene.current.getBoundingClientRect();
    pointer.current = {
      x: ((e.clientX - box.left) / box.width) * 2 - 1,
      y: 1 - ((e.clientY - box.top) / box.height) * 2,
    };
    scene.current.style.setProperty('--film-x', `${pointer.current.x * 8}px`);
    scene.current.style.setProperty('--film-y', `${-pointer.current.y * 5}px`);
  };
  return (
    <>
      <button onClick={launch}>
        <Play size={13} />
        Ver video
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="runway-dialog"
          role="dialog"
          aria-labelledby="runway-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          <div
            className="runway-scene"
            ref={scene}
            onPointerMove={move}
            onPointerLeave={() => {
              pointer.current = { x: 0, y: 0 };
              scene.current.style.setProperty('--film-x', '0px');
              scene.current.style.setProperty('--film-y', '0px');
            }}
          >
            {open && (
              <CatalogParticles pointer={pointer} signal={signal} runway reduced={!!reduced} stamp={chapter.at} />
            )}
            <div className="runway-light" />
            <div className="runway-floor" />
            <header className="runway-header">
              <span>
                <img src={icon} alt="" />
                Crazy Kids <small>Estudio de colección</small>
              </span>
              <button onClick={close} aria-label="Cerrar pasarela">
                <X size={20} />
                <span>Volver al catálogo</span>
              </button>
            </header>
            <div className="runway-editorial">
              <h2 id="runway-title">FOCUS</h2>
              <p>
                El movimiento
                <br />
                lo cambia todo.
              </p>
              <span>
                Conjunto deportivo
                <br />
                Negro / azul petróleo
              </span>
            </div>
            <div className="runway-screen">
              <video
                ref={video}
                src={film}
                poster={poster}
                muted
                playsInline
                preload="metadata"
                aria-label="Película Focus"
                onTimeUpdate={update}
                onLoadedMetadata={() => setDuration(video.current.duration || 30.36)}
                onPlay={() => {
                  setPlaying(true);
                  signal.current.playing = true;
                }}
                onPause={() => {
                  setPlaying(false);
                  signal.current.playing = false;
                }}
                onPlaying={() => setWaiting(false)}
                onWaiting={() => setWaiting(true)}
                onEnded={() => {
                  setPlaying(false);
                  signal.current.playing = false;
                }}
                onError={() => {
                  setWaiting(false);
                  setError('El video no pudo cargarse. Cierra la pasarela y vuelve a abrirla.');
                }}
              />
              {!playing && !error && (
                <button
                  className="runway-play"
                  onClick={() => {
                    if (video.current.ended) video.current.currentTime = 0;
                    play();
                  }}
                  aria-label="Reproducir película"
                >
                  <Play size={30} fill="currentColor" />
                </button>
              )}
              {waiting && playing && (
                <span className="runway-loading" role="status">
                  Cargando película…
                </span>
              )}
            </div>
            <div className="runway-chapter" aria-live="polite">
              <span>{String(runwayChapters.indexOf(chapter) + 1).padStart(2, '0')} / 04</span>
              <strong>{chapter.label}</strong>
              <p>
                La colección,
                <br />
                desde otra perspectiva.
              </p>
            </div>
            <div className="runway-console">
              {error && <p role="alert">{error}</p>}
              <div className="runway-transport">
                <button
                  aria-label={playing ? 'Pausar video' : 'Reproducir video'}
                  onClick={() => (playing ? video.current.pause() : play())}
                >
                  {playing ? <Pause size={20} /> : <Play size={20} />}
                </button>
                <button
                  aria-label="Reiniciar video"
                  onClick={() => {
                    video.current.currentTime = 0;
                    update();
                  }}
                >
                  <RotateCcw size={17} />
                </button>
                <span>{clock(time)}</span>
                <input
                  type="range"
                  min="0"
                  max={duration}
                  step="0.1"
                  value={time}
                  aria-label="Posición del video"
                  onChange={(e) => {
                    video.current.currentTime = Number(e.target.value);
                    update();
                  }}
                />
                <span>{clock(duration)}</span>
              </div>
              <nav aria-label="Momentos del video">
                {runwayChapters.map((c) => (
                  <button
                    key={c.at}
                    aria-pressed={chapter === c}
                    onClick={() => {
                      video.current.currentTime = c.at;
                      update();
                    }}
                  >
                    {c.label}
                    <small>{clock(c.at)}</small>
                  </button>
                ))}
              </nav>
              <small>Película original · luces y partículas reaccionan a sus colores y cambios de imagen</small>
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}

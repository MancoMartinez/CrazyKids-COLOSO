/* Trazos propios. Sin librería de íconos: quince paths de 1.5 px sobre
   una caja de 24, todos con el mismo grosor y las mismas terminaciones. */
const P = {
  resumen: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  chat: 'M20 12a7 7 0 0 1-7 7H8l-4 3v-4.6A7 7 0 0 1 11 5h2a7 7 0 0 1 7 7z',
  bolsa: 'M4 8h16l-1.2 12H5.2zM9 8V6a3 3 0 0 1 6 0v2',
  pedido: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h6M10 16h4',
  camion: 'M2 7h11v10H2zM13 10h4l3 3v4h-7zM6.5 19.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2M17.5 19.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2',
  ciclo: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5',
  grafico: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c0-4 3.6-6 8-6s8 2 8 6',
  caja: 'M12 2.5 21 7v10l-9 4.5L3 17V7zM3 7l9 4.5L21 7M12 11.5V21',
  cine: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M10 8.5l6 3.5-6 3.5z',
  play: 'M7 4.5 19.5 12 7 19.5z',
  pausa: 'M8 4.5h3.2v15H8zM12.8 4.5H16v15h-3.2z',
  atras: 'M18.5 5v14L8 12zM6 5v14',
  adelante: 'M5.5 5v14L16 12zM18 5v14',
  reiniciar: 'M4 12a8 8 0 1 0 2.6-5.9M4 3v5h5',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5',
  cerrar: 'M6 6l12 12M18 6 6 18',
  flecha: 'M5 12h13M13 6.5 18.5 12 13 17.5',
  visto: 'M5 12.5 10 17.5 19.5 7',
  aviso: 'M12 3.5 21.5 20H2.5zM12 10v4.2M12 17.2v.2',
  sol: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M19.1 4.9l-1.9 1.9M6.8 17.2l-1.9 1.9',
  luna: 'M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7',
}
const RELLENO = new Set(['play', 'pausa', 'atras', 'adelante'])

export default function Ico({ n, s = 18 }) {
  const d = P[n]
  if (!d) return null
  const lleno = RELLENO.has(n)
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"
      fill={lleno ? 'currentColor' : 'none'} stroke={lleno ? 'none' : 'currentColor'}
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

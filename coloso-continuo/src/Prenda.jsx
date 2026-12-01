/* Siluetas de producto. El maestro real de Crazy Kids no incluye
   fotografía todavía, así que cada categoría se dibuja en trazo. El
   espacio de la foto real queda reservado y su llegada no obliga a
   rehacer nada. */
const D = {
  camiseta: 'M30 27 42 20q8 7 16 0l12 7 8 14-10 5v34H32V46l-10-5z',
  body: 'M32 25 44 18q6 7 12 0l12 7 6 14-8 4v22q-16 12-32 0V43l-8-4z',
  conjunto: 'M31 24 42 18q8 6 16 0l11 6 7 12-9 4v14H33V44l-9-4zM34 62h32l-2 18H52l-2-10-2 10H36z',
  jean: 'M32 22h36l-3 58H54l-4-32-4 32H35z',
  vestido: 'M34 25 44 18q6 7 12 0l10 7 6 12-8 4 12 42H26l12-42-8-4z',
  buzo: 'M30 28 42 21q8 6 16 0l12 7 8 15-10 5v33H32V48l-10-5zM42 21q8 9 16 0M42 60h16v10H42z',
}

export default function Prenda({ tipo = 'camiseta' }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block' }}>
      <defs>
        <linearGradient id={`p-${tipo}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b8bff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fb79be" stopOpacity=".65" />
        </linearGradient>
      </defs>
      <path d={D[tipo] || D.camiseta} fill="none" stroke={`url(#p-${tipo})`}
        strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

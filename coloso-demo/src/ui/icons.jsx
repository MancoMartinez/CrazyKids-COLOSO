// Iconos propios de COLOSO, dibujados con el oficio de la confección: cuadrícula de 24 px, trazo de 1,7 y remates
// redondos, como hilo. La parte «viva» de cada objeto va en .ic-a y toma el color del área (--ic-accent).
// Misma forma de uso que lucide-react: <IconoCorte size={20} />.
import React from 'react';

const make = (name, body) => {
  const Icon = ({ size = 20, className = '', ...rest }) => (
    <svg
      className={`ic ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {body}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};

export const IconoCorte = make(
  'IconoCorte',
  <>
    <circle cx="6" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <path d="M8.6 7.5 20 17M8.6 16.5 20 7" />
    <path className="ic-a" d="M14 12h.01" />
  </>,
);
export const IconoCarrete = make(
  'IconoCarrete',
  <>
    <path d="M6 3h12M6 21h12M8 3v18M16 3v18" />
    <path className="ic-a" d="M8 7l8 2M8 11l8 2M8 15l8 2" />
  </>,
);
export const IconoAguja = make(
  'IconoAguja',
  <>
    <path d="M4 20 18.5 5.5" />
    <ellipse cx="19.5" cy="4.5" rx="1.2" ry="2.2" transform="rotate(45 19.5 4.5)" />
    <path className="ic-a" d="M19 6c-3 6-9 4-12 10" strokeDasharray="2 2.5" />
  </>,
);
export const IconoLona = make(
  'IconoLona',
  <>
    <path d="M7 7c-2 3-3 7-2 11 .3 1.5 1.6 3 3.5 3h7c1.9 0 3.2-1.5 3.5-3 1-4 0-8-2-11" />
    <path d="M7 7h10M9 7 8 3M15 7l1-4M10 4c1 1 3 1 4 0" />
    <path className="ic-a" d="M8 13h8" strokeDasharray="2 2" />
  </>,
);
export const IconoLonaLista = make(
  'IconoLonaLista',
  <>
    <path d="M7 7c-2 3-3 7-2 11 .3 1.5 1.6 3 3.5 3h7c1.9 0 3.2-1.5 3.5-3 1-4 0-8-2-11" />
    <path d="M7 7h10M9 7 8 3M15 7l1-4" />
    <path className="ic-a" d="m9 14 2 2 4-4" />
  </>,
);
export const IconoMolde = make(
  'IconoMolde',
  <>
    <path d="M5 4h9l5 5v11H5z" />
    <path className="ic-a" d="M7.5 6.5h6l3 3v8h-9z" strokeDasharray="1.8 1.8" />
    <path d="M12 4l-1 2M5 13h2" />
  </>,
);
export const IconoTalla = make(
  'IconoTalla',
  <>
    <path d="M3 12 9 5h11v14H9z" />
    <circle cx="8.5" cy="12" r="1.4" />
    <path className="ic-a" d="M13 9.5h4M13 14.5h4" />
  </>,
);
export const IconoMedida = make(
  'IconoMedida',
  <>
    <rect x="3" y="8" width="18" height="8" rx="2" />
    <path className="ic-a" d="M7 8v3M11 8v4M15 8v3M19 8v4" />
  </>,
);
export const IconoOrden = make(
  'IconoOrden',
  <>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
    <path className="ic-a" d="M9 8h6M9 12h6" />
    <path d="M9 16h3" />
  </>,
);
export const IconoOrdenNueva = make(
  'IconoOrdenNueva',
  <>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4" />
    <path className="ic-a" d="M12 11v6M9 14h6" />
  </>,
);
export const IconoRevision = make(
  'IconoRevision',
  <>
    <path d="M6 3h12v9" />
    <path d="M6 3v18h6" />
    <path className="ic-a" d="M9 8h6M9 12h3" />
    <circle cx="16.5" cy="16.5" r="3" />
    <path d="m21 21-2.4-2.4" />
  </>,
);
export const IconoSubir = make(
  'IconoSubir',
  <>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4" />
    <path className="ic-a" d="M12 17v-6M9.5 13.5 12 11l2.5 2.5" />
  </>,
);
export const IconoClientes = make(
  'IconoClientes',
  <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3.5 20c.6-3.4 2.8-5.5 5.5-5.5s4.9 2.1 5.5 5.5" />
    <path className="ic-a" d="M15.5 5.5h5v6h-5l-1.5-3z" />
  </>,
);
export const IconoPrecio = make(
  'IconoPrecio',
  <>
    <path d="M3 12V4h8l10 10-8 8z" />
    <circle cx="7.5" cy="8.5" r="1.3" />
    <path className="ic-a" d="M13.5 11.5c-1-1-3 0-2 1.5s3 .5 2 2-3 .5-3 .5M12.5 10.5l-.6-.6M14.6 17.1l-.6-.6" />
  </>,
);
export const IconoIndicadores = make(
  'IconoIndicadores',
  <>
    <path d="M4 20h16" />
    <path d="M6.5 20v-6M11.5 20V8M16.5 20v-9" />
    <path className="ic-a" d="M5 10.5 10 6l4 3 5.5-5" strokeDasharray="2 2" />
  </>,
);
export const IconoInventario = make(
  'IconoInventario',
  <>
    <path d="M4 21V5h16v16M4 13h16" />
    <path className="ic-a" d="M7.5 9h3M13.5 9h3M7.5 17h3M13.5 17h3" />
  </>,
);
export const IconoSurtido = make(
  'IconoSurtido',
  <>
    <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7" />
    <circle cx="7" cy="18" r="1.8" />
    <circle cx="17" cy="18" r="1.8" />
    <path className="ic-a" d="M6 10.5h5" strokeDasharray="1.8 1.8" />
  </>,
);
export const IconoRemision = make(
  'IconoRemision',
  <>
    <path d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21z" />
    <path className="ic-a" d="M9.5 8h5M9.5 11.5h5" />
    <path d="M9.5 15h2.5" />
  </>,
);
export const IconoPermisos = make(
  'IconoPermisos',
  <>
    <rect x="5" y="10" width="14" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    <path className="ic-a" d="M12 14v3" />
  </>,
);
export const IconoResumen = make(
  'IconoResumen',
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 9h18M9 9v11" />
    <path className="ic-a" d="M12 13h6M12 16.5h4" />
  </>,
);
export const IconoEstaciones = make(
  'IconoEstaciones',
  <>
    <circle cx="5" cy="6" r="2" />
    <circle cx="12" cy="18" r="2" />
    <circle cx="19" cy="6" r="2" />
    <path className="ic-a" d="M6.4 7.6 10.6 16.4M13.4 16.4l4.2-8.8M7 6h10" strokeDasharray="1.8 1.8" />
  </>,
);
export const IconoImperfecto = make(
  'IconoImperfecto',
  <>
    <path d="M8 3 4 6l2 4 1.5-1V21h9V9l1.5 1 2-4-4-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z" />
    <path className="ic-a" d="m10 13 4 4M14 13l-4 4" />
  </>,
);
export const IconoRecibir = make(
  'IconoRecibir',
  <>
    <path d="M3 9l9-5 9 5v11H3z" />
    <path d="M3 9h18" />
    <path className="ic-a" d="M12 12v6M9.5 15.5 12 18l2.5-2.5" />
  </>,
);
export const IconoMaquila = make(
  'IconoMaquila',
  <>
    <path d="M3 21V10l5 3V10l5 3V6h8v15z" />
    <path className="ic-a" d="M7 17h2M12 17h2M17 17h1" />
  </>,
);
export const IconoCostos = make(
  'IconoCostos',
  <>
    <circle cx="12" cy="12" r="9" />
    <path
      className="ic-a"
      d="M14.8 9c-.6-1-1.7-1.5-2.8-1.5-1.6 0-2.8.9-2.8 2.2 0 3 5.6 1.6 5.6 4.6 0 1.3-1.2 2.2-2.8 2.2-1.2 0-2.3-.6-2.8-1.6M12 6v1.5M12 16.5V18"
    />
  </>,
);
// Diseño: un lápiz sobre una muestra de tela con su puntada.
export const IconoDiseno = make(
  'IconoDiseno',
  <>
    <rect x="3" y="7" width="12" height="13" rx="1.5" />
    <path className="ic-a" d="M5.5 9.5h7v8h-7z" strokeDasharray="2 2" />
    <path d="M14 14 20 4l1.5 1.5L15.5 15.5 13.5 16z" />
  </>,
);

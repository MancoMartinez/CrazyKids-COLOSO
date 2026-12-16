import Rayos from './Rayos.jsx';
import * as I from './icons.jsx';

// Pieza de marca al pie del menú: bloques planos en los colores del área, un estallido de rayos que gira despacio y el
// ícono del área al centro. Decorativa.
const ICON = {
  sales: I.IconoOrden,
  store: I.IconoRemision,
  storeadmin: I.IconoSurtido,
  warehouse: I.IconoLona,
  admin: I.IconoCorte,
  direction: I.IconoResumen,
  design: I.IconoDiseno,
};

export default function AreaArt({ area }) {
  const Icon = ICON[area] || I.IconoMolde;
  return (
    <div className="area-art" aria-hidden="true">
      <span className="aa-bloque aa-b1" />
      <span className="aa-bloque aa-b2" />
      <span className="aa-bloque aa-b3" />
      <Rayos className="aa-rayos" n={24} rings={[[0.3, 0.6], [0.66, 1]]} width={0.085} />
      <span className="aa-icon">
        <Icon size={26} />
      </span>
    </div>
  );
}

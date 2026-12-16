import Rayos from './Rayos.jsx';

// Fondo de marca: Blanco Algodón con bloques planos y estallidos de rayos del sistema gráfico de Crazy Kids, en el
// color del área (--area) y su segundo color (--area-2). Va fijo detrás de todo y no anima.
export default function TallerBackdrop({ area = 'access' }) {
  return (
    <div className={`taller-backdrop fondo-${area}`} aria-hidden="true">
      <span className="fondo-bloque fondo-b1" />
      <span className="fondo-bloque fondo-b2" />
      <span className="fondo-bloque fondo-b3" />
      <Rayos className="fondo-rayos fondo-r1" n={32} rings={[[0.2, 0.52], [0.58, 1]]} width={0.07} />
      <Rayos className="fondo-rayos fondo-r2" n={14} rings={[[0.36, 1]]} width={0.14} />
    </div>
  );
}

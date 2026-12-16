import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from './store.js';
import { LiveBanner } from './LiveSales.jsx';
export const tourSteps = [
  [
    'Ventas',
    'sales',
    'new',
    'Orden con colores',
    'Continúa el borrador de práctica: la misma referencia en azul y rosa. Guarda la orden y muestra su copia PDF.',
  ],
  [
    'Ventas',
    'sales',
    'review',
    'Revisar y reservar',
    'Abre la orden guardada, revisa color, talla y destino. Enviar a Bodega reserva las prendas; aún no las descuenta.',
  ],
  [
    'Producción',
    'admin',
    'cuts/29',
    'Trazo y corte',
    'Aprueba el trazo, confirma que ya se cortó y asigna cantidades a un satélite.',
  ],
  [
    'Producción',
    'admin',
    'cuts/28',
    'Un corte, dos referencias',
    'Carga J2530 × 100 y J20901 × 50. Confirma terminación. Este corte no pertenece exclusivamente a la orden de venta.',
  ],
  [
    'Maquila',
    'admin',
    'maquila',
    'Trabajo externo',
    'Muestra a Rodolfo Granados: es un contratista externo, separado de los satélites de confección de CK.',
  ],
  [
    'Bodega',
    'warehouse',
    'receipts',
    'Recepción con imperfectos',
    'Recibe J2530: talla 4 con 48 aptas y 2 en corrección; talla 6 con 50 aptas. Recibe J20901: 50 aptas en talla 8.',
  ],
  [
    'Producción',
    'admin',
    'satellites',
    'Cuenta bloqueada',
    'En Gonzalo Rodríguez, muestra por qué las dos prendas pendientes todavía impiden preparar la cuenta.',
  ],
  [
    'Bodega',
    'warehouse',
    'imperfects',
    'Recibir correcciones',
    'Registra el regreso de las dos prendas corregidas. Aumenta el inventario azul y se libera la cuenta.',
  ],
  [
    'Producción',
    'admin',
    'satellites',
    'Preparar cuenta',
    'Completa una identificación de ejemplo para Gonzalo y prepara la cuenta de $560.000. Firma y pago siguen pendientes.',
  ],
  [
    'Bodega',
    'warehouse',
    'tasks',
    'Empacar por cliente y color',
    'Selecciona X6311. Registra cada color por separado; abre el pedido completo, verifica destino y paquetes y confirma despacho.',
  ],
  [
    'Bodega',
    'warehouse',
    'completed',
    'Consultar el envío',
    'Abre el despacho para mostrar destinatario, ciudad, dirección y todas las prendas enviadas.',
  ],
];
// compact: dentro de las áreas, sin práctica activa, solo un botón discreto (prototipo de trabajo, 15 dic).
export default function OperationsTour({ compact = false }) {
  const demo = useStore((s) => s.demo),
    dispatch = useStore((s) => s.dispatch),
    setRole = useStore((s) => s.setOpsRole),
    navigate = useNavigate();
  const [error, setError] = useState('');
  if (demo.liveSales) return <LiveBanner />;
  const practice = !!demo.operationsBackup,
    index = demo.operationsTourStep || 0,
    step = tourSteps[index];
  function open(i) {
    dispatch({ type: 'OPS_TOUR_STEP', index: i });
    setRole(tourSteps[i][1]);
    navigate(`/demo/operations/${tourSteps[i][1]}/${tourSteps[i][2]}`);
  }
  function start() {
    try {
      const probe = 'ck-practice-storage-check';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      dispatch({ type: 'OPS_PRACTICE_START' });
      open(0);
    } catch {
      try {
        dispatch({ type: 'OPS_PRACTICE_END' });
      } catch {}
      setError(
        'No fue posible guardar el respaldo. Se conservaron tus datos originales; libera espacio antes de iniciar la práctica.',
      );
    }
  }
  if (compact && !practice)
    return (
      <div className="tour-mini">
        <button className="wk-btn quiet" onClick={start}>
          Práctica guiada
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <section
      className={`operations-tour ${practice ? 'is-practice' : 'is-idle'}`}
      aria-label="Recorrido para la presentación"
    >
      <div className="tour-intro">
        <strong>{practice ? 'Práctica activa · datos originales respaldados' : 'Recorrido de presentación'}</strong>
        {practice && <progress aria-label="Avance del recorrido" max={tourSteps.length} value={index + 1} />}
        <p>
          {practice
            ? `${index + 1} de ${tourSteps.length} · ${step[3]} — ${step[4]}`
            : 'Ensaya el proceso con ejemplos nuevos y vuelve después a tus datos originales. Ventas y producción se conectan a través del inventario.'}
        </p>
      </div>
      <div className="production-actions">
        {practice ? (
          <>
            <button className="wk-btn primary" onClick={() => open(Math.min(index + 1, tourSteps.length - 1))}>
              {index === tourSteps.length - 1 ? 'Ver despachos' : 'Siguiente paso'}
            </button>
            <button
              className="wk-btn"
              onClick={() => {
                dispatch({ type: 'OPS_PRACTICE_RESTART' });
                open(0);
              }}
            >
              Reiniciar solo práctica
            </button>
            <button
              className="wk-btn"
              onClick={() => {
                dispatch({ type: 'OPS_PRACTICE_END' });
                setRole(null);
                navigate('/demo/operations');
              }}
            >
              Volver a mis datos
            </button>
          </>
        ) : (
          <button className="wk-btn primary" onClick={start}>
            Iniciar práctica con respaldo
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <details>
        <summary>Ver los {tourSteps.length} pasos</summary>
        <ol>
          {tourSteps.map((s, i) => (
            <li key={s[3]}>
              <button className="wk-text-button" disabled={!practice} onClick={() => open(i)}>
                {i + 1}. {s[0]} · {s[3]}
              </button>
              <p>{s[4]}</p>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

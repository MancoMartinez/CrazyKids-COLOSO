import React, { useEffect, useReducer } from 'react';
import { sesionServidor } from './sesion.js';

function useConexion() {
  const [, refrescar] = useReducer((n) => n + 1, 0);
  const { cliente } = sesionServidor;
  useEffect(() => cliente.suscribir(refrescar), [cliente]);
  return { enLinea: cliente.enLinea, n: cliente.pendientes.length };
}
const sinConexion = (n) =>
  n
    ? `Sin conexión · ${n} ${n === 1 ? 'cambio' : 'cambios'} por guardar. No cierres esta ventana.`
    : 'Sin conexión · reconectando';

// Estado del guardado en el pie del menú: guardado, guardando o sin conexión.
export default function Conexion() {
  const { enLinea, n } = useConexion();
  return (
    <span>
      <span className={`work-online${enLinea ? '' : ' is-off'}`} />
      {!enLinea ? 'Sin conexión' : n ? 'Guardando…' : 'Guardado · datos compartidos'}
    </span>
  );
}

// Aviso sobre el contenido: en celular el pie del menú no se ve y un corte de internet no puede pasar inadvertido.
export function SinConexion() {
  const { enLinea, n } = useConexion();
  return enLinea ? null : (
    <p className="sin-conexion" role="alert">
      {sinConexion(n)}
    </p>
  );
}

// Si el servidor rechaza una acción (por ejemplo, otra persona ya la hizo), el motivo sale en el aviso de siempre.
export function useAvisoServidor(avisar) {
  useEffect(
    () =>
      sesionServidor?.cliente.suscribir((c) => {
        const motivo = c.leerAviso();
        if (motivo) avisar(motivo);
      }),
    [avisar],
  );
}

import React, { useEffect, useState } from 'react';
import { pedir } from './api.js';
import { sesionServidor } from './sesion.js';

// Martha entrega contraseñas temporales. Se muestran una sola vez y la persona la cambia al entrar.
export default function CuentasPanel() {
  const [cuentas, setCuentas] = useState([]),
    [confirmar, setConfirmar] = useState(null),
    [temporal, setTemporal] = useState(null),
    [error, setError] = useState('');
  const traer = async (tarea) => {
    setError('');
    try {
      const r = await tarea();
      if (!r.bien) setError(r.motivo);
      return r;
    } catch (e) {
      setError(e.message);
      return {};
    }
  };
  const cargar = async () => {
    const r = await traer(() => pedir('/api/cuentas'));
    if (r.bien) setCuentas(r.cuentas);
  };
  useEffect(() => {
    cargar();
  }, []);
  const entregar = async (c) => {
    setConfirmar(null);
    const r = await traer(() => pedir(`/api/cuentas/${c.id}/clave`, {}));
    if (r.clave) {
      setTemporal({ ...c, clave: r.clave });
      cargar();
    }
  };
  return (
    <section className="production-panel">
      <div className="wk-section-head">
        <div>
          <h2>Usuarios y contraseñas</h2>
          <p>Entrega una contraseña temporal a quien la olvidó. Su sesión abierta se cierra y la cambia al entrar.</p>
        </div>
      </div>
      {temporal && (
        <p className="cuenta-temporal" role="status">
          {temporal.nombre} · usuario <strong>{temporal.id}</strong> · contraseña temporal{' '}
          <strong>{temporal.clave}</strong>. Anótala ahora: no se vuelve a mostrar.
        </p>
      )}
      {error && (
        <p className="wk-error" role="alert">
          {error}
        </p>
      )}
      <div className="wk-table-scroll">
        <table className="wk-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Usuario</th>
              <th>Contraseña</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {cuentas.map((c) => (
              <tr key={c.id}>
                <td>
                  {c.nombre}
                  <br />
                  <small>{c.titulo}</small>
                </td>
                <td>{c.id}</td>
                <td>{!c.creada ? 'Sin crear' : c.temporal ? 'Temporal, por cambiar' : 'Propia'}</td>
                <td>
                  {c.id === sesionServidor.usuario.id ? (
                    'Tu cuenta'
                  ) : confirmar === c.id ? (
                    <>
                      <button className="wk-btn primary" onClick={() => entregar(c)}>
                        Sí, cambiarla
                      </button>{' '}
                      <button className="wk-btn" onClick={() => setConfirmar(null)}>
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button className="wk-btn" onClick={() => setConfirmar(c.id)}>
                      Contraseña nueva
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import { pedir } from './api.js';

export default function CambiarClave({ actualInicial = '', alTerminar, cancelar }) {
  const [actual, setActual] = useState(actualInicial),
    [nueva, setNueva] = useState(''),
    [otra, setOtra] = useState(''),
    [error, setError] = useState(''),
    [ocupado, setOcupado] = useState(false);
  const guardar = async (e) => {
    e.preventDefault();
    if (nueva !== otra) return setError('Las dos contraseñas nuevas no coinciden.');
    setOcupado(true);
    setError('');
    try {
      const r = await pedir('/api/clave', { actual, nueva });
      if (r.bien) alTerminar();
      else setError(r.motivo);
    } catch (x) {
      setError(x.message);
    }
    setOcupado(false);
  };
  const campo = (titulo, valor, poner, auto) => (
    <label>
      {titulo}
      <input
        type="password"
        autoComplete={auto}
        maxLength={200}
        value={valor}
        onChange={(e) => poner(e.target.value)}
      />
    </label>
  );
  return (
    <form className="work-login" onSubmit={guardar}>
      {!actualInicial && campo('Contraseña actual', actual, setActual, 'current-password')}
      {campo('Contraseña nueva · mínimo 8 caracteres', nueva, setNueva, 'new-password')}
      {campo('Repite la contraseña nueva', otra, setOtra, 'new-password')}
      <button className="wk-btn primary" disabled={ocupado || !actual || nueva.length < 8 || !otra}>
        Guardar contraseña
      </button>
      {cancelar && (
        <button type="button" className="wk-btn quiet" onClick={cancelar}>
          Cancelar
        </button>
      )}
      {error && (
        <p className="wk-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

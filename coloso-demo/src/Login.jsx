import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { users, demoKey } from './users.js';
import { roles } from './operationsModel.js';

// Entrada de demostración: muestra qué ve cada tipo de usuario. No es seguridad real.
export default function Login({ onEnter }) {
  const [id, setId] = useState(''),
    [key, setKey] = useState(''),
    [error, setError] = useState('');
  const u = users.find((x) => x.id === id);
  const enter = (e) => {
    e.preventDefault();
    if (!u) return;
    if (key !== demoKey) {
      setError('Clave incorrecta. La clave de demostración es 1234.');
      return;
    }
    onEnter(u);
  };
  return (
    <form className="work-login" onSubmit={enter}>
      <div className="work-access-list" role="radiogroup" aria-label="Usuario">
        {users.map((x) => (
          <button
            type="button"
            role="radio"
            aria-checked={x.id === id}
            key={x.id}
            onClick={() => {
              setId(x.id);
              setError('');
            }}
          >
            <span className="work-access-icon">{x.name.replace('Crazy Kids · ', '').slice(0, 2).toUpperCase()}</span>
            <span>
              <strong>{x.name}</strong>
              <b>
                {roles[x.role].label} · {x.title}
              </b>
              <small>{x.sees}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="work-login-key">
        <label>
          Clave de {u ? u.name : 'usuario'}
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            value={key}
            disabled={!u}
            onChange={(e) => {
              setKey(e.target.value);
              setError('');
            }}
          />
        </label>
        <button className="wk-btn primary" disabled={!u || !key}>
          Entrar <ArrowRight size={16} />
        </button>
      </div>
      {error && (
        <p className="wk-error" role="alert">
          {error}
        </p>
      )}
      <p className="wk-caption">
        Clave de demostración para todos los usuarios: 1234. Acceso simulado para mostrar qué ve cada persona: los datos
        viven en este navegador y no hay servidor. Los usuarios de Producción y de los locales son genéricos.
      </p>
    </form>
  );
}

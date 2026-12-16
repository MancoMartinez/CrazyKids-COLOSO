import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { demoKey, findUser } from './users.js';

// Inicio de sesión: usuario y contraseña, con opción de recordar el usuario en el equipo. En la demo la contraseña
// es la misma para todos y no es seguridad real; las cuentas propias llegan con el servidor.
// El usuario se reconoce con findUser (users.js).

const REMEMBER = 'coloso-usuario';
const remembered = () => {
  try {
    return localStorage.getItem(REMEMBER) || '';
  } catch {
    return '';
  }
};

export default function Login({ onEnter }) {
  const [name, setName] = useState(remembered),
    [key, setKey] = useState(''),
    [show, setShow] = useState(false),
    [remember, setRemember] = useState(() => !!remembered()),
    [error, setError] = useState('');
  const enter = (e) => {
    e.preventDefault();
    const u = findUser(name);
    if (!u || key !== demoKey) {
      setError('Usuario o contraseña incorrectos.');
      return;
    }
    try {
      if (remember) localStorage.setItem(REMEMBER, name.trim());
      else localStorage.removeItem(REMEMBER);
    } catch {
      /* sin almacenamiento: se entra igual */
    }
    onEnter(u);
  };
  return (
    <form className="work-login" onSubmit={enter}>
      <label>
        Usuario
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
        />
      </label>
      <label className="login-pass">
        Contraseña
        <input
          type={show ? 'text' : 'password'}
          autoComplete="current-password"
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setError('');
          }}
        />
        <button
          type="button"
          className="login-eye"
          aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={show}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </label>
      <button className="wk-btn primary" disabled={!name.trim() || !key}>
        Ingresar <ArrowRight size={16} />
      </button>
      <label className="login-remember">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        Recordar mi usuario en este equipo
      </label>
      <p className="login-help">¿No puedes entrar? Pide tu usuario o una contraseña nueva a Administración.</p>
      {error && (
        <p className="wk-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

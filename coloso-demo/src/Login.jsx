import React from 'react';
import { demoKey, findUser } from './users.js';
import LoginForm from './ui/LoginForm.jsx';

// Acceso de la demo: la contraseña es la misma para todos y no es seguridad real. Las cuentas propias están en el
// servidor (server/aplicacion/cuentas.js) y su página de acceso en src/servidor/Acceso.jsx.
export default function Login({ onEnter }) {
  return (
    <LoginForm
      ingresar={(name, key) => {
        const u = findUser(name);
        if (!u || key !== demoKey) return 'Usuario o contraseña incorrectos.';
        // Entra después de que el formulario guarde «Recordar mi usuario».
        setTimeout(() => onEnter(u));
        return '';
      }}
    />
  );
}

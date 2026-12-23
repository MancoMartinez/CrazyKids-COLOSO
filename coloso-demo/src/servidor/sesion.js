// Sesión con servidor: la prepara arranque.jsx antes de cargar la app. En la demo vale null.
import { pedir } from './api.js';

export const sesionServidor = globalThis.__COLOSO_SESION__ || null;

export async function salir() {
  try {
    await pedir('/api/salir', {}, { salirSiVence: false });
  } catch {
    /* sin conexión: igual vuelve a la página de acceso */
  }
  location.assign('/');
}

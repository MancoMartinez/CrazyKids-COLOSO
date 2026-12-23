// Llamadas a la API de COLOSO. Si la sesión terminó, vuelve a la página de acceso.
export class ErrorDeRed extends Error {}

export async function pedir(ruta, datos, { salirSiVence = true } = {}) {
  let r;
  try {
    r = await fetch(ruta, {
      method: datos === undefined ? 'GET' : 'POST',
      headers: datos === undefined ? {} : { 'Content-Type': 'application/json' },
      body: datos === undefined ? undefined : JSON.stringify(datos),
      signal: AbortSignal.timeout(35000),
    });
  } catch {
    throw new ErrorDeRed('No hay conexión con COLOSO. Revisa el internet e intenta de nuevo.');
  }
  if (r.status === 401 && salirSiVence) location.assign('/');
  // Un 5xx es del servidor o del camino (reinicio, despliegue): se puede reintentar.
  if (r.status >= 500) throw new ErrorDeRed('COLOSO no respondió. Intenta de nuevo en un momento.');
  const cuerpo = await r.json().catch(() => ({}));
  return { ...cuerpo, estado: r.status, bien: r.ok };
}

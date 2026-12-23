// Entrada de la app con servidor. Primero trae los datos que esta persona puede ver; después carga COLOSO.
// El orden importa: los modelos leen los datos de referencia al importarse.
import { pedir, ErrorDeRed } from './api.js';
import { ClienteColoso } from './cliente.js';

async function arrancar() {
  const inicio = await pedir('/api/estado');
  if (inicio.estado === 401 || inicio.estado === 403) return location.assign('/');
  globalThis.__COLOSO_DATOS__ = inicio.referencia;
  const [{ operationsReducer }, { userById }] = await Promise.all([
    import('../operationsModel.js'),
    import('../users.js'),
  ]);
  const usuario = userById(inicio.usuario),
    cliente = new ClienteColoso({
      inicio,
      pedir,
      ErrorDeRed,
      reducir: (estado, a) =>
        operationsReducer(estado, { ...a.datos, type: 'OPS', kind: a.kind, role: usuario.role, user: usuario.id }),
    });
  globalThis.__COLOSO_SESION__ = { usuario, cliente };
  if (!location.hash.startsWith(`#/demo/operations/${usuario.role}`))
    location.hash = `#/demo/operations/${usuario.role}`;
  cliente.escuchar(new EventSource('/api/eventos'));
  addEventListener('beforeunload', (e) => {
    if (cliente.pendientes.length) e.preventDefault();
  });
  await import('../main.jsx');
}

arrancar().catch((e) => {
  console.error(e);
  const raiz = document.getElementById('root');
  raiz.textContent = '';
  const p = document.createElement('p'),
    b = document.createElement('button');
  p.textContent = e instanceof ErrorDeRed ? e.message : 'COLOSO no pudo abrir. Intenta de nuevo.';
  b.textContent = 'Intentar de nuevo';
  b.onclick = () => location.reload();
  raiz.className = 'arranque-error';
  raiz.append(p, b);
});

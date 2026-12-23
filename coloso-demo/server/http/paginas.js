// Archivos de la web. La página de acceso es pública; el resto de la app se entrega solo con sesión iniciada.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import fastifyStatic from '@fastify/static';

export function archivosPublicos(manifiesto, entrada = 'acceso.html') {
  const salida = new Set(),
    vistos = new Set();
  const seguir = (k) => {
    const m = manifiesto[k];
    if (!m || vistos.has(k)) return;
    vistos.add(k);
    for (const f of [m.file, ...(m.css || []), ...(m.assets || [])]) salida.add(f);
    for (const i of [...(m.imports || []), ...(m.dynamicImports || [])]) seguir(i);
  };
  seguir(entrada);
  return salida;
}

export async function paginas(app, { carpeta, sesionDe }) {
  if (!existsSync(join(carpeta, 'acceso.html')))
    throw new Error('Falta compilar la web. Ejecuta: npm run servidor:web');
  const publicos = archivosPublicos(JSON.parse(readFileSync(join(carpeta, '.vite/manifest.json'), 'utf8')));
  await app.register(fastifyStatic, { root: carpeta, serve: false });

  app.get('/', async (req, res) => {
    const s = await sesionDe(req, res);
    res.header('Cache-Control', 'no-store');
    return res.sendFile(s && !s.cambiar ? 'app.html' : 'acceso.html', { cacheControl: false });
  });
  app.get('/assets/*', async (req, res) => {
    const archivo = `assets/${req.params['*']}`;
    if (!publicos.has(archivo)) {
      const s = await sesionDe(req, res);
      if (!s || s.cambiar) return res.code(401).header('Cache-Control', 'no-store').send();
      res.header('Cache-Control', 'private, max-age=31536000, immutable');
    } else res.header('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(archivo, { cacheControl: false });
  });
}

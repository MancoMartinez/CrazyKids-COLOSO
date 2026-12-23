// API de COLOSO. Traduce HTTP a los servicios; aquí no hay reglas del negocio.
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import compress from '@fastify/compress';
import { paginas } from './paginas.js';
import { rutaEventos } from './eventos.js';
import { referenciaDe } from '../aplicacion/vista.js';

const COOKIE = 'coloso_sesion';
const texto = (max, min = 1) => ({ type: 'string', minLength: min, maxLength: max });
const cuerpo = (properties, required = Object.keys(properties)) => ({
  schema: { body: { type: 'object', additionalProperties: false, properties, required } },
});

export async function crearApp({ operacion, cuentas, referencia, carpetaWeb, seguro = false, registro = false }) {
  const app = Fastify({
    // Una petición normal no se anota; los errores sí salen por consola.
    logger: registro && { level: 'warn' },
    trustProxy: seguro,
    bodyLimit: 1024 * 1024,
    // Un número no se vuelve texto por su cuenta: lo que no cumple el formato se rechaza.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });
  await app.register(cookie);
  await app.register(compress);

  const opciones = { httpOnly: true, sameSite: 'lax', secure: seguro, path: '/', maxAge: 12 * 3600 };
  // fly.io escribe la dirección real en Fly-Client-IP; fuera de fly.io no se confía en ese encabezado.
  const equipo = (req) => (seguro && req.headers['fly-client-ip']) || req.ip;
  async function sesionDe(req, res) {
    const s = await cuentas.sesion(req.cookies[COOKIE]);
    if (s?.extendida) res.setCookie(COOKIE, req.cookies[COOKIE], opciones);
    return s;
  }

  app.addHook('onRequest', async (req, res) => {
    res.headers({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      ...(seguro ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
    });
    // Otra página web no puede enviar cambios usando la sesión abierta de una persona.
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.origin) {
      let host = '';
      try {
        host = new URL(req.headers.origin).host;
      } catch {
        /* origen inválido: se rechaza abajo */
      }
      if (host !== req.headers.host) return res.code(403).send({ motivo: 'Origen no permitido.' });
    }
  });
  app.setErrorHandler((e, req, res) => {
    const codigo = e.statusCode >= 400 && e.statusCode < 500 ? e.statusCode : 500;
    if (codigo === 500) console.error(req.method, req.routeOptions?.url, e);
    res
      .code(codigo)
      .send({ motivo: codigo === 500 ? 'COLOSO no pudo responder. Intenta de nuevo.' : 'Datos inválidos.' });
  });

  app.get('/salud', async () => ({ ok: true }));
  await paginas(app, { carpeta: carpetaWeb, sesionDe });

  app.post('/api/entrar', cuerpo({ usuario: texto(100), clave: texto(200) }), async (req, res) => {
    const r = await cuentas.entrar(req.body.usuario, req.body.clave, equipo(req));
    if (!r.ok) return res.code(401).send({ motivo: r.motivo });
    res.setCookie(COOKIE, r.token, opciones);
    return { cambiar: r.cambiar };
  });
  app.post('/api/salir', async (req, res) => {
    await cuentas.salir(req.cookies[COOKIE]);
    res.clearCookie(COOKIE, { path: '/' });
    return { ok: true };
  });

  // Desde aquí todo exige sesión.
  await app.register(async (privada) => {
    privada.addHook('preHandler', async (req, res) => {
      req.sesion = await sesionDe(req, res);
      if (!req.sesion) return res.code(401).send({ motivo: 'Tu sesión terminó. Ingresa otra vez.' });
      if (req.sesion.cambiar && !['/api/clave', '/api/sesion'].includes(req.routeOptions.url))
        return res.code(403).send({ motivo: 'Cambia tu contraseña para continuar.' });
    });
    privada.addHook('onSend', async (req, res) => {
      res.header('Cache-Control', 'no-store');
    });
    privada.get('/api/sesion', async (req) => ({ nombre: req.sesion.usuario.name, cambiar: req.sesion.cambiar }));
    privada.post('/api/clave', cuerpo({ actual: texto(200), nueva: texto(200) }), async (req, res) => {
      const r = await cuentas.cambiarClave(req.sesion, req.body.actual, req.body.nueva);
      return r.ok ? r : res.code(400).send({ motivo: r.motivo });
    });
    privada.get('/api/estado', async (req) => {
      const { usuario } = req.sesion;
      return {
        usuario: usuario.id,
        referencia: referenciaDe(referencia, usuario),
        ...(await operacion.estadoPara(usuario)),
      };
    });
    privada.post(
      '/api/acciones',
      cuerpo({ id: texto(64, 8), kind: texto(40), datos: { type: 'object' } }),
      async (req, res) => {
        const r = await operacion.ejecutar(req.sesion.usuario, req.body);
        return r.ok ? r : res.code(409).send(r);
      },
    );
    rutaEventos(privada, { operacion, cuentas });

    const soloMartha = async (req, res) => {
      if (!req.sesion.usuario.caps.includes('authorize'))
        return res.code(403).send({ motivo: 'Solo Martha maneja las cuentas.' });
    };
    privada.get('/api/cuentas', { preHandler: soloMartha }, async () => ({ cuentas: await cuentas.listar() }));
    privada.post('/api/cuentas/:id/clave', { preHandler: soloMartha }, async (req, res) => {
      if (req.params.id === req.sesion.usuario.id)
        return res.code(400).send({ motivo: 'Cambia tu propia contraseña con «Cambiar mi contraseña».' });
      const clave = await cuentas.restablecer(req.params.id);
      return clave ? { clave } : res.code(404).send({ motivo: 'Ese usuario no existe.' });
    });
  });
  return app;
}

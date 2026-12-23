import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { crearApp } from '../http/app.js';
import { nuevo } from './apoyo.js';

function webFalsa() {
  const d = mkdtempSync(join(tmpdir(), 'coloso-web-'));
  for (const c of ['assets', '.vite']) mkdirSync(join(d, c));
  for (const [f, x] of [
    ['acceso.html', 'ACCESO'],
    ['app.html', 'APP'],
    ['assets/acceso.js', '1'],
    ['assets/app.js', '2'],
  ])
    writeFileSync(join(d, f), x);
  writeFileSync(
    join(d, '.vite/manifest.json'),
    JSON.stringify({ 'acceso.html': { file: 'assets/acceso.js' }, 'app.html': { file: 'assets/app.js' } }),
  );
  return d;
}
async function servidor(t) {
  const s = await nuevo(),
    app = await crearApp({ ...s, carpetaWeb: webFalsa() }),
    { nuevas } = await s.cuentas.crearFaltantes(),
    claves = Object.fromEntries(nuevas.map((n) => [n.id, n.clave]));
  t.after(async () => {
    await app.close();
    await s.db.cerrar();
  });
  const pedir = (method, url, galleta, payload, headers = {}) =>
    app.inject({ method, url, payload, headers: { ...(galleta ? { cookie: galleta } : {}), ...headers } });
  const entrar = async (usuario, clave = claves[usuario]) => {
    const r = await pedir('POST', '/api/entrar', '', { usuario, clave });
    return { r, galleta: r.cookies[0] && `${r.cookies[0].name}=${r.cookies[0].value}` };
  };
  const conClave = async (u) => {
    const { galleta } = await entrar(u);
    assert.equal(
      (await pedir('POST', '/api/clave', galleta, { actual: claves[u], nueva: `propia-de-${u}` })).statusCode,
      200,
    );
    return galleta;
  };
  return { ...s, app, claves, pedir, entrar, conClave };
}
const accion = (kind, datos = {}) => ({ id: randomUUID(), kind, datos });

test('sin sesión no se entrega ningún dato ni archivo de la app', async (t) => {
  const { pedir } = await servidor(t);
  for (const url of ['/api/estado', '/api/eventos', '/api/sesion', '/api/cuentas', '/assets/app.js'])
    assert.equal((await pedir('GET', url)).statusCode, 401, url);
  assert.equal((await pedir('POST', '/api/acciones', '', accion('SUBMIT'))).statusCode, 401);
  assert.equal((await pedir('GET', '/')).body, 'ACCESO');
  assert.equal((await pedir('GET', '/assets/acceso.js')).statusCode, 200);
  for (const url of ['/.vite/manifest.json', '/assets/../app.html', '/assets/%2e%2e/app.html', '/app.html'])
    assert.notEqual((await pedir('GET', url)).statusCode, 200, url);
});

test('la contraseña temporal obliga a crear una propia', async (t) => {
  const { pedir, entrar, claves } = await servidor(t);
  const { r, galleta } = await entrar('bodega');
  assert.equal(r.json().cambiar, true);
  assert.match(r.headers['set-cookie'], /HttpOnly/);
  assert.equal((await pedir('GET', '/api/estado', galleta)).statusCode, 403);
  assert.equal((await pedir('GET', '/', galleta)).body, 'ACCESO');
  assert.equal((await pedir('POST', '/api/clave', galleta, { actual: claves.bodega, nueva: 'corta' })).statusCode, 400);
  assert.equal(
    (await pedir('POST', '/api/clave', galleta, { actual: claves.bodega, nueva: 'una clave propia' })).statusCode,
    200,
  );
  assert.equal((await pedir('GET', '/', galleta)).body, 'APP');
  assert.equal((await pedir('GET', '/api/estado', galleta)).json().usuario, 'bodega');
  assert.equal((await entrar('Paola', 'una clave propia')).r.statusCode, 200, 'también entra con su nombre');
  assert.equal((await entrar('bodega')).r.statusCode, 401, 'la temporal ya no sirve');
});

test('seis intentos fallidos bloquean, y un usuario inexistente responde igual', async (t) => {
  const { entrar } = await servidor(t);
  const mal = (await entrar('martha', 'x')).r.json(),
    nadie = (await entrar('fantasma', 'x')).r.json();
  assert.deepEqual(mal, nadie);
  for (let i = 0; i < 5; i++) await entrar('martha', 'x');
  assert.match((await entrar('martha')).r.json().motivo, /Demasiados intentos/);
  assert.equal((await entrar('adiela')).r.statusCode, 200);
});

test('salir cierra la sesión de verdad y otra web no puede enviar cambios', async (t) => {
  const { pedir, conClave } = await servidor(t);
  const g = await conClave('diseno'),
    nota = () => accion('DESIGN_NOTE', { noteType: 'Otro', text: 'hola' });
  assert.equal((await pedir('POST', '/api/acciones', g, nota())).statusCode, 200);
  assert.equal((await pedir('POST', '/api/acciones', g, nota(), { origin: 'https://otra.example' })).statusCode, 403);
  assert.equal((await pedir('POST', '/api/acciones', g, { ...nota(), extra: 1 })).statusCode, 400);
  await pedir('POST', '/api/salir', g);
  assert.equal((await pedir('POST', '/api/acciones', g, nota())).statusCode, 401);
});

test('solo Martha entrega contraseñas, y al hacerlo cierra la sesión de esa persona', async (t) => {
  const { pedir, conClave } = await servidor(t);
  const martha = await conClave('martha'),
    yazmin = await conClave('yazmin'),
    bodega = await conClave('bodega');
  assert.equal((await pedir('POST', '/api/cuentas/bodega/clave', yazmin, {})).statusCode, 403);
  assert.equal((await pedir('GET', '/api/cuentas', bodega)).statusCode, 403);
  const r = await pedir('POST', '/api/cuentas/bodega/clave', martha, {});
  assert.match(r.json().clave, /^\w{4}-\w{4}-\w{4}$/);
  assert.equal((await pedir('GET', '/api/estado', bodega)).statusCode, 401);
});

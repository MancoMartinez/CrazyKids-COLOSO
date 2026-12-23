// Cifrado de contraseñas y de la llave (scrypt, un solo sentido) y generación de valores al azar.
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
const LARGO = 32;

export async function cifrar(texto) {
  const sal = randomBytes(16);
  return `scrypt:${sal.toString('base64')}:${(await derivar(texto, sal, LARGO)).toString('base64')}`;
}
export async function coincide(texto, guardado) {
  const [, sal, clave] = String(guardado).split(':');
  return timingSafeEqual(await derivar(texto, Buffer.from(sal, 'base64'), LARGO), Buffer.from(clave, 'base64'));
}
// Cuando el usuario no existe se compara contra esta, para tardar lo mismo y no revelar qué usuarios hay.
export const claveFalsa = await cifrar(randomBytes(12).toString('hex'));

// Sin letras ni números que se confunden al dictarlos (0/o, 1/l).
const letras = 'abcdefghjkmnpqrstuvwxyz23456789';
export const claveTemporal = () =>
  Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => letras[randomInt(letras.length)]).join('')).join('-');
export const llaveNueva = () => String(randomInt(0, 1e8)).padStart(8, '0');
export const testigo = () => randomBytes(32).toString('base64url');
export const huella = (t) => createHash('sha256').update(t).digest('hex');

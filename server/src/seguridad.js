// Contraseñas y tokens de sesión. Solo se guardan hashes; nunca el valor original.
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const LONGITUD_HASH = 64;

// Formato guardado: scrypt$<sal>$<hash>
export async function crearHashClave(clave) {
  const sal = randomBytes(16).toString('hex');
  const hash = await scrypt(clave, sal, LONGITUD_HASH);
  return `scrypt$${sal}$${hash.toString('hex')}`;
}

export async function verificarClave(clave, guardado) {
  const [algoritmo, sal, hex] = String(guardado ?? '').split('$');
  if (algoritmo !== 'scrypt' || !sal || !hex) return false;
  const esperado = Buffer.from(hex, 'hex');
  const calculado = await scrypt(clave, sal, esperado.length);
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}

// El token viaja en una cookie; en la base solo se guarda su huella (SHA-256).
export const nuevoToken = () => randomBytes(32).toString('base64url');
export const huellaToken = (token) => createHash('sha256').update(token).digest('hex');

// Consultas compartidas de permisos: las usan el middleware y la ruta de sesión.
import { consultar } from '../../db.js';

// Nivel de un módulo para un rol: 'ninguno' | 'propio' | 'ver' | 'todo'
export const nivelDe = async (rol, modulo) => {
  const [fila] = await consultar('SELECT nivel FROM rol_permisos WHERE rol = ? AND modulo = ?', [rol, modulo]);
  return fila?.nivel ?? 'ninguno';
};

// Mapa completo { modulo: nivel } para el rol de la sesión
export const permisosDeRol = async (rol) => {
  if (!rol) return {};
  const filas = await consultar('SELECT modulo, nivel FROM rol_permisos WHERE rol = ?', [rol]);
  return Object.fromEntries(filas.map((f) => [f.modulo, f.nivel]));
};

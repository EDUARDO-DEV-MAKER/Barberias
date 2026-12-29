// Reglas de acceso. Se aplican en el servidor: ocultar un menú no basta.
// Niveles de la matriz: ninguno < propio (solo lo suyo) y ver (solo ver) < todo.
import { nivelDe } from './consultas/comun/permisos.js';

export const ROLES_BARBERIA = ['dueno', 'encargado', 'recepcion', 'barbero'];

// Qué niveles cumplen cada exigencia mínima de una ruta
const cumple = {
  propio: ['propio', 'todo'],
  ver: ['ver', 'todo'],
  todo: ['todo'],
};

// Exige que el rol tenga el módulo en al menos el nivel indicado
export const requerirPermiso = (modulo, minimo = 'ver') => async (req, res, next) => {
  try {
    if (!req.sesion) return res.status(401).json({ error: 'Inicia sesión para continuar' });
    if (!req.sesion.rol) return res.status(403).json({ error: 'No tienes permiso para ver esta información' });
    const nivel = await nivelDe(req.sesion.rol, modulo);
    if (!cumple[minimo].includes(nivel)) {
      return res.status(403).json({ error: 'No tienes permiso para ver esta información' });
    }
    req.nivel = nivel;
    next();
  } catch (err) {
    next(err);
  }
};

// Exige un rol de barbería concreto (sin mirar la matriz)
export const requerirRol = (...roles) => (req, res, next) => {
  if (!req.sesion) return res.status(401).json({ error: 'Inicia sesión para continuar' });
  if (!req.sesion.rol || !roles.includes(req.sesion.rol)) {
    return res.status(403).json({ error: 'No tienes permiso para ver esta información' });
  }
  next();
};

// Exige que el usuario sea administrador de la plataforma.
export const requerirAdmin = (req, res, next) => {
  if (!req.sesion) return res.status(401).json({ error: 'Inicia sesión para continuar' });
  if (!req.sesion.es_admin_plataforma) {
    return res.status(403).json({ error: 'Solo el administrador de la plataforma puede ver esto' });
  }
  next();
};

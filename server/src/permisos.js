// Reglas de acceso por rol. Se aplican en el servidor: ocultar un menú no basta.

export const ROLES_BARBERIA = ['dueno', 'encargado', 'recepcion', 'barbero'];

// Exige una sesión con alguno de los roles indicados dentro de la barbería.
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

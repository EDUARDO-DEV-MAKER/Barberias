// Consultas del módulo A05 · Planes. Las rutas solo llaman estas funciones.
import { consultar } from '../../db.js';

export const listarPlanes = () =>
  consultar(
    `SELECT p.id, p.nombre, p.precio_mensual, p.max_sucursales, p.activo,
            (SELECT COUNT(*) FROM suscripciones s WHERE s.plan_id = p.id) AS barberias
       FROM planes p
      ORDER BY p.precio_mensual, p.id`,
  );

export const crearPlan = async ({ nombre, precio_mensual, max_sucursales }) => {
  const r = await consultar(
    'INSERT INTO planes (nombre, precio_mensual, max_sucursales, activo) VALUES (?, ?, ?, 1)',
    [nombre, precio_mensual, max_sucursales],
  );
  return r.insertId;
};

export const actualizarPlan = async (id, { nombre, precio_mensual, max_sucursales }) => {
  const r = await consultar(
    'UPDATE planes SET nombre = ?, precio_mensual = ?, max_sucursales = ? WHERE id = ?',
    [nombre, precio_mensual, max_sucursales, id],
  );
  return r.affectedRows > 0;
};

export const cambiarActivoPlan = async (id, activo) => {
  const r = await consultar('UPDATE planes SET activo = ? WHERE id = ?', [activo ? 1 : 0, id]);
  return r.affectedRows > 0;
};

// Borra un plan solo si ninguna barbería lo usa. Si lo usa, devuelve 'en_uso'.
export const eliminarPlan = async (id) => {
  const [uso] = await consultar('SELECT COUNT(*) AS total FROM suscripciones WHERE plan_id = ?', [id]);
  if (uso.total > 0) return 'en_uso';
  try {
    const r = await consultar('DELETE FROM planes WHERE id = ?', [id]);
    return r.affectedRows > 0 ? 'ok' : 'no_existe';
  } catch (err) {
    // El plan quedó referenciado en el historial (suscripcion_eventos)
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.errno === 1451) return 'en_uso';
    throw err;
  }
};

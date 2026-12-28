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

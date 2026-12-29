// Catálogo de servicios de la barbería (B14). Todas filtran por negocio_id.
import { consultar, pool } from '../../db.js';

export const listarServicios = (negocio) =>
  consultar(
    'SELECT id, nombre, descripcion, precio, duracion_min, activo FROM servicios WHERE negocio_id = ? ORDER BY activo DESC, nombre',
    [negocio],
  );

export const crearServicio = async (negocio, d) => {
  const [r] = await pool.query(
    'INSERT INTO servicios (negocio_id, nombre, descripcion, precio, duracion_min) VALUES (?, ?, ?, ?, ?)',
    [negocio, d.nombre, d.descripcion || null, d.precio, d.duracion_min],
  );
  return r.insertId;
};

export const actualizarServicio = async (negocio, id, d) => {
  const [r] = await pool.query(
    'UPDATE servicios SET nombre = ?, descripcion = ?, precio = ?, duracion_min = ?, activo = ? WHERE negocio_id = ? AND id = ?',
    [d.nombre, d.descripcion || null, d.precio, d.duracion_min, d.activo, negocio, id],
  );
  return r.affectedRows > 0;
};

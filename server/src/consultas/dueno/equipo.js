// Equipo de la barbería (B16, B17): barberos, sus sucursales, servicios y horarios. Filtra por negocio_id.
import { consultar, pool } from '../../db.js';

// El dueño ve todas las sucursales. Otros roles solo la suya si su cuenta está limitada a una.
export const listarSucursales = (negocio, sucursalMiembro = null) =>
  consultar(
    'SELECT id, nombre FROM sucursales WHERE negocio_id = ? AND (? IS NULL OR id = ?) ORDER BY nombre',
    [negocio, sucursalMiembro, sucursalMiembro],
  );

export async function listarEquipo(negocio) {
  const [barberos, sucursales, servicios, horarios] = await Promise.all([
    consultar('SELECT id, nombre, telefono, comision_pct, activo FROM barberos WHERE negocio_id = ? ORDER BY nombre', [negocio]),
    consultar('SELECT barbero_id, sucursal_id FROM barbero_sucursales WHERE negocio_id = ?', [negocio]),
    consultar('SELECT barbero_id, servicio_id FROM barbero_servicios WHERE negocio_id = ?', [negocio]),
    consultar(
      `SELECT barbero_id, sucursal_id, dia_semana, TIME_FORMAT(entra, '%H:%i') AS entra, TIME_FORMAT(sale, '%H:%i') AS sale
         FROM horarios WHERE negocio_id = ? ORDER BY dia_semana, entra`,
      [negocio],
    ),
  ]);
  return barberos.map((b) => ({
    ...b,
    sucursales: sucursales.filter((x) => x.barbero_id === b.id).map((x) => x.sucursal_id),
    servicios: servicios.filter((x) => x.barbero_id === b.id).map((x) => x.servicio_id),
    horarios: horarios.filter((x) => x.barbero_id === b.id),
  }));
}

// Alta (id nulo) o edición de un barbero, con sus sucursales y servicios, en una transacción
export async function guardarBarbero(negocio, id, d) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    let barberoId = id;
    if (!barberoId) {
      const [r] = await conexion.query(
        'INSERT INTO barberos (negocio_id, nombre, telefono, comision_pct) VALUES (?, ?, ?, ?)',
        [negocio, d.nombre, d.telefono || null, d.comision_pct],
      );
      barberoId = r.insertId;
    } else {
      const [r] = await conexion.query(
        'UPDATE barberos SET nombre = ?, telefono = ?, comision_pct = ?, activo = ? WHERE negocio_id = ? AND id = ?',
        [d.nombre, d.telefono || null, d.comision_pct, d.activo, negocio, barberoId],
      );
      if (!r.affectedRows) {
        const [[existe]] = await conexion.query('SELECT id FROM barberos WHERE negocio_id = ? AND id = ?', [negocio, barberoId]);
        if (!existe) { await conexion.rollback(); return null; }
      }
    }

    // Horarios de sucursales que ya no tiene se quitan antes de quitar la asignación
    await conexion.query(
      'DELETE FROM horarios WHERE negocio_id = ? AND barbero_id = ? AND sucursal_id NOT IN (?)',
      [negocio, barberoId, d.sucursales],
    );
    await conexion.query('DELETE FROM barbero_sucursales WHERE negocio_id = ? AND barbero_id = ?', [negocio, barberoId]);
    for (const sucursal of d.sucursales) {
      await conexion.query('INSERT INTO barbero_sucursales (negocio_id, barbero_id, sucursal_id) VALUES (?, ?, ?)', [negocio, barberoId, sucursal]);
    }

    await conexion.query('DELETE FROM barbero_servicios WHERE negocio_id = ? AND barbero_id = ?', [negocio, barberoId]);
    for (const servicio of d.servicios) {
      await conexion.query('INSERT INTO barbero_servicios (negocio_id, barbero_id, servicio_id) VALUES (?, ?, ?)', [negocio, barberoId, servicio]);
    }

    await conexion.commit();
    return barberoId;
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

// Reemplaza el horario semanal del barbero. Cada fila indica la sucursal donde trabaja ese turno.
export async function reemplazarHorarios(negocio, barberoId, filas) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    await conexion.query('DELETE FROM horarios WHERE negocio_id = ? AND barbero_id = ?', [negocio, barberoId]);
    for (const f of filas) {
      await conexion.query(
        'INSERT INTO horarios (negocio_id, barbero_id, sucursal_id, dia_semana, entra, sale) VALUES (?, ?, ?, ?, ?, ?)',
        [negocio, barberoId, f.sucursal_id, f.dia_semana, f.entra, f.sale],
      );
    }
    await conexion.commit();
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

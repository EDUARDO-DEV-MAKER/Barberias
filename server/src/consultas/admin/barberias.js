// Consultas del módulo A01–A03 · Barberías (alta, lista, edición, suspensión, usuarios).
import { consultar, pool } from '../../db.js';
import { crearHashClave } from '../../seguridad.js';

export const listarBarberias = () =>
  consultar(
    `SELECT n.id, n.nombre, n.slug, n.telefono,
            p.id AS plan_id, p.nombre AS plan, p.max_sucursales,
            s.vigente_hasta, s.suspendida,
            (SELECT COUNT(*) FROM sucursales su WHERE su.negocio_id = n.id) AS sucursales
       FROM negocios n
       LEFT JOIN suscripciones s ON s.negocio_id = n.id
       LEFT JOIN planes p ON p.id = s.plan_id
      ORDER BY n.nombre`,
  );

export const listarMiembros = () =>
  consultar(
    `SELECT m.negocio_id, u.id AS usuario_id, u.nombre, u.correo, m.rol, m.sucursal_id
       FROM miembros m
       JOIN usuarios u ON u.id = m.usuario_id
      ORDER BY m.negocio_id, u.nombre`,
  );

// Alta completa: barbería, suscripción, reglas, sucursal principal. Todo o nada.
export async function crearBarberia({ nombre, slug, telefono, plan_id }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [neg] = await conexion.query(
      'INSERT INTO negocios (nombre, slug, telefono) VALUES (?, ?, ?)',
      [nombre, slug, telefono || null],
    );
    await conexion.query(
      'INSERT INTO suscripciones (negocio_id, plan_id, vigente_hasta) VALUES (?, ?, CURDATE() + INTERVAL 1 MONTH)',
      [neg.insertId, plan_id],
    );
    await conexion.query('INSERT INTO reglas_citas (negocio_id) VALUES (?)', [neg.insertId]);
    await conexion.query("INSERT INTO sucursales (negocio_id, nombre) VALUES (?, 'Principal')", [neg.insertId]);
    await conexion.commit();
    return neg.insertId;
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

export async function actualizarBarberia(id, { nombre, slug, telefono, plan_id }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [r] = await conexion.query(
      'UPDATE negocios SET nombre = ?, slug = ?, telefono = ? WHERE id = ?',
      [nombre, slug, telefono || null, id],
    );
    if (!r.affectedRows) {
      await conexion.rollback();
      return false;
    }
    await conexion.query('UPDATE suscripciones SET plan_id = ? WHERE negocio_id = ?', [plan_id, id]);
    await conexion.commit();
    return true;
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

export async function suspenderBarberia(id, suspendida) {
  const r = await consultar('UPDATE suscripciones SET suspendida = ? WHERE negocio_id = ?', [suspendida ? 1 : 0, id]);
  return r.affectedRows > 0;
}

// Borra la barbería solo si la base lo permite (si tiene datos, la base lo impide).
export async function eliminarBarberia(id) {
  try {
    const r = await consultar('DELETE FROM negocios WHERE id = ?', [id]);
    return r.affectedRows > 0 ? 'ok' : 'no_existe';
  } catch (err) {
    if (err.errno === 1451) return 'en_uso';
    throw err;
  }
}

// Agrega una persona a la barbería. Si el correo ya existe, usa esa cuenta.
export async function agregarMiembro(negocioId, { nombre, correo, clave, rol, sucursal_id }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [existente] = await conexion.query('SELECT id FROM usuarios WHERE correo = ?', [correo]);
    let usuarioId = existente?.id;
    if (!usuarioId) {
      const hash = await crearHashClave(clave);
      const [u] = await conexion.query(
        'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
        [nombre, correo, hash],
      );
      usuarioId = u.insertId;
    }
    await conexion.query(
      'INSERT INTO miembros (negocio_id, usuario_id, rol, sucursal_id) VALUES (?, ?, ?, ?)',
      [negocioId, usuarioId, rol, sucursal_id ?? null],
    );
    await conexion.commit();
    return usuarioId;
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

export const quitarMiembro = async (negocioId, usuarioId) => {
  const r = await consultar('DELETE FROM miembros WHERE negocio_id = ? AND usuario_id = ?', [negocioId, usuarioId]);
  return r.affectedRows > 0;
};

// ---- Sucursales ----
export const listarSucursales = () =>
  consultar('SELECT id, negocio_id, nombre FROM sucursales ORDER BY negocio_id, nombre');

export const crearSucursal = async (negocioId, nombre) => {
  const r = await consultar('INSERT INTO sucursales (negocio_id, nombre) VALUES (?, ?)', [negocioId, nombre]);
  return r.insertId;
};

export const renombrarSucursal = async (negocioId, id, nombre) => {
  const r = await consultar('UPDATE sucursales SET nombre = ? WHERE id = ? AND negocio_id = ?', [nombre, id, negocioId]);
  return r.affectedRows > 0;
};

// Devuelve 'ok', 'no_existe' o 'en_uso' (si tiene barberos o citas asignadas)
export const eliminarSucursal = async (negocioId, id) => {
  try {
    const r = await consultar('DELETE FROM sucursales WHERE id = ? AND negocio_id = ?', [id, negocioId]);
    return r.affectedRows > 0 ? 'ok' : 'no_existe';
  } catch (err) {
    if (err.errno === 1451) return 'en_uso';
    throw err;
  }
};

// ---- Usuarios de una barbería ----
// Devuelve true si se guardó, false si la persona no está en la barbería, o un texto con el motivo
// si la cuenta pertenece a otra barbería (cambiar su correo o nombre afectaría a las dos).
export async function actualizarMiembro(negocioId, usuarioId, { nombre, correo, rol, sucursal_id }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [[cuenta]] = await conexion.query(
      `SELECT u.nombre, u.correo, (SELECT COUNT(*) FROM miembros x WHERE x.usuario_id = u.id) AS barberias
         FROM usuarios u WHERE u.id = ? FOR UPDATE`,
      [usuarioId],
    );
    if (cuenta && cuenta.barberias > 1 && (cuenta.correo !== correo || cuenta.nombre !== nombre)) {
      await conexion.rollback();
      return 'compartida';
    }
    const [m] = await conexion.query(
      'UPDATE miembros SET rol = ?, sucursal_id = ? WHERE negocio_id = ? AND usuario_id = ?',
      [rol, sucursal_id ?? null, negocioId, usuarioId],
    );
    if (!m.affectedRows) {
      await conexion.rollback();
      return false;
    }
    await conexion.query('UPDATE usuarios SET nombre = ?, correo = ? WHERE id = ?', [nombre, correo, usuarioId]);
    await conexion.commit();
    return true;
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

// Revisa que el nombre o el teléfono no estén ya en otra barbería. Devuelve el mensaje o null.
export async function datosRepetidos({ nombre, telefono }, excluirId = 0) {
  const [igual] = await consultar(
    'SELECT id FROM negocios WHERE LOWER(nombre) = LOWER(?) AND id <> ? LIMIT 1',
    [nombre, excluirId],
  );
  if (igual) return 'Ya existe una barbería con ese nombre.';
  if (telefono) {
    const [tel] = await consultar(
      'SELECT id FROM negocios WHERE telefono = ? AND id <> ? LIMIT 1',
      [telefono, excluirId],
    );
    if (tel) return 'Ese teléfono ya pertenece a otra barbería.';
  }
  return null;
}

// Confirma que la sucursal pertenece a la barbería
export const sucursalDeBarberia = async (negocioId, sucursalId) => {
  const [s] = await consultar('SELECT id FROM sucursales WHERE id = ? AND negocio_id = ?', [sucursalId, negocioId]);
  return Boolean(s);
};

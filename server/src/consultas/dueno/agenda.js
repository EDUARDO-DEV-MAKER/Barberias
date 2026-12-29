// Consultas de la agenda de la barbería (B02 · Nueva cita). Todas filtran por negocio_id.
import { consultar, pool } from '../../db.js';

// La base guarda en UTC. Las horas de la barbería son Ciudad de México (UTC-6),
// el mismo criterio que usan el panel y las vistas.
const DESFASE_HORAS = 6;
const aUTC = (fecha, hora) => {
  const d = new Date(`${fecha}T${hora}:00Z`);
  d.setUTCHours(d.getUTCHours() + DESFASE_HORAS);
  return d;
};
// Fecha de hoy en Ciudad de México (YYYY-MM-DD) y suma de días a una fecha de ese formato
const aFecha = (d) => new Date(d.getTime() - DESFASE_HORAS * 3600 * 1000).toISOString().slice(0, 10);
const sumarDias = (fecha, n) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const aSQL = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
const deSQL = (texto) => new Date(`${texto.replace(' ', 'T')}Z`);
const aMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};
const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// Datos para llenar el formulario: barberos (con sus sucursales y servicios), servicios, clientes y reglas
export async function opcionesNuevaCita(negocio, sucursalMiembro = null) {
  const [filasBarberos, servicios, clientes, sucursales, [reglas], asignaciones] = await Promise.all([
    consultar(
      `SELECT b.id, b.nombre, bs.sucursal_id
         FROM barberos b
         JOIN barbero_sucursales bs ON bs.negocio_id = b.negocio_id AND bs.barbero_id = b.id
        WHERE b.negocio_id = ? ORDER BY b.nombre`,
      [negocio],
    ),
    consultar('SELECT id, nombre, precio, duracion_min FROM servicios WHERE negocio_id = ? ORDER BY nombre', [negocio]),
    consultar('SELECT id, nombre, telefono FROM clientes WHERE negocio_id = ? ORDER BY nombre LIMIT 500', [negocio]),
    consultar(
      'SELECT id, nombre FROM sucursales WHERE negocio_id = ? AND (? IS NULL OR id = ?) ORDER BY nombre',
      [negocio, sucursalMiembro, sucursalMiembro],
    ),
    consultar('SELECT intervalo_min, anticipacion_min, dias_adelante FROM reglas_citas WHERE negocio_id = ?', [negocio]),
    consultar('SELECT barbero_id, servicio_id FROM barbero_servicios WHERE negocio_id = ?', [negocio]),
  ]);

  const barberos = new Map();
  for (const f of filasBarberos) {
    if (!barberos.has(f.id)) barberos.set(f.id, { id: f.id, nombre: f.nombre, sucursales: [], servicios: [] });
    barberos.get(f.id).sucursales.push(f.sucursal_id);
  }
  for (const a of asignaciones) barberos.get(a.barbero_id)?.servicios.push(a.servicio_id);

  return {
    barberos: [...barberos.values()],
    servicios,
    clientes,
    sucursales,
    reglas: reglas ?? { intervalo_min: 15, anticipacion_min: 60, dias_adelante: 30 },
  };
}

// Horas libres de un barbero en una sucursal para una fecha y una duración
export async function horasDisponibles(negocio, { barbero, sucursal, fecha, duracion }) {
  const dia = new Date(`${fecha}T12:00:00Z`).getUTCDay();
  const horarios = await consultar(
    `SELECT TIME_FORMAT(entra, '%H:%i') AS entra, TIME_FORMAT(sale, '%H:%i') AS sale
       FROM horarios
      WHERE negocio_id = ? AND barbero_id = ? AND sucursal_id = ? AND dia_semana = ?`,
    [negocio, barbero, sucursal, dia],
  );
  if (horarios.length === 0) return [];

  const [reglas] = await consultar(
    'SELECT intervalo_min, anticipacion_min, dias_adelante FROM reglas_citas WHERE negocio_id = ?',
    [negocio],
  );
  const intervalo = reglas?.intervalo_min ?? 15;
  const anticipacion = reglas?.anticipacion_min ?? 60;
  const diasAdelante = reglas?.dias_adelante ?? 30;

  // Fuera del rango de reservas (ni pasado ni más allá de los días permitidos)
  const hoyMX = aFecha(new Date());
  if (fecha < hoyMX || fecha > sumarDias(hoyMX, diasAdelante)) return [];

  const inicioDia = aUTC(fecha, '00:00');
  const finDia = new Date(inicioDia.getTime() + 24 * 3600 * 1000);
  const rango = [aSQL(inicioDia), aSQL(finDia)];

  const ocupados = await consultar(
    `SELECT DATE_FORMAT(inicio, '%Y-%m-%d %H:%i:%s') AS inicio, DATE_FORMAT(fin, '%Y-%m-%d %H:%i:%s') AS fin
       FROM citas
      WHERE negocio_id = ? AND barbero_id = ? AND estado NOT IN ('cancelada','no_asistio')
        AND inicio < ? AND fin > ?`,
    [negocio, barbero, rango[1], rango[0]],
  );
  const bloqueados = await consultar(
    `SELECT DATE_FORMAT(inicio, '%Y-%m-%d %H:%i:%s') AS inicio, DATE_FORMAT(fin, '%Y-%m-%d %H:%i:%s') AS fin
       FROM bloqueos
      WHERE negocio_id = ? AND barbero_id = ? AND inicio < ? AND fin > ?`,
    [negocio, barbero, rango[1], rango[0]],
  );
  const ocupadoRangos = [...ocupados, ...bloqueados].map((r) => [deSQL(r.inicio), deSQL(r.fin)]);

  const limite = Date.now() + anticipacion * 60 * 1000;
  const libres = new Set();
  for (const h of horarios) {
    for (let t = aMinutos(h.entra); t + duracion <= aMinutos(h.sale); t += intervalo) {
      const hora = aHora(t);
      const inicio = aUTC(fecha, hora);
      const fin = new Date(inicio.getTime() + duracion * 60 * 1000);
      if (inicio.getTime() < limite) continue;
      const choca = ocupadoRangos.some(([a, b]) => inicio < b && fin > a);
      if (!choca) libres.add(hora);
    }
  }
  return [...libres].sort();
}

// Duración y precio de los servicios elegidos, validando que pertenezcan al negocio y al barbero
export async function servicioParaCita(negocio, barbero, idsEntrada) {
  const ids = [...new Set(idsEntrada)]; // sin repetidos
  const servicios = await consultar(
    'SELECT id, precio, duracion_min FROM servicios WHERE negocio_id = ? AND id IN (?)',
    [negocio, ids],
  );
  if (servicios.length !== ids.length) return { error: 'Algún servicio no existe en la barbería.' };

  const haces = await consultar(
    'SELECT servicio_id FROM barbero_servicios WHERE negocio_id = ? AND barbero_id = ? AND servicio_id IN (?)',
    [negocio, barbero, ids],
  );
  if (haces.length !== ids.length) return { error: 'Ese barbero no realiza todos los servicios elegidos.' };

  return {
    servicios,
    duracion: servicios.reduce((s, x) => s + x.duracion_min, 0),
  };
}

// Crea la cita y sus servicios en una sola transacción. La base revisa el choque de horarios y la suscripción.
export async function crearCita(negocio, { sucursal_id, barbero_id, cliente_id, nuevo_cliente, fecha, hora, servicios, duracion }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    let clienteId = cliente_id;
    if (!clienteId) {
      const [c] = await conexion.query(
        'INSERT INTO clientes (negocio_id, nombre, telefono) VALUES (?, ?, ?)',
        [negocio, nuevo_cliente.nombre, nuevo_cliente.telefono || null],
      );
      clienteId = c.insertId;
    }

    const inicio = aUTC(fecha, hora);
    const fin = new Date(inicio.getTime() + duracion * 60 * 1000);
    const [cita] = await conexion.query(
      `INSERT INTO citas (negocio_id, sucursal_id, barbero_id, cliente_id, inicio, fin, estado, origen)
       VALUES (?, ?, ?, ?, ?, ?, 'confirmada', 'mostrador')`,
      [negocio, sucursal_id, barbero_id, clienteId, aSQL(inicio), aSQL(fin)],
    );

    for (const s of servicios) {
      await conexion.query(
        'INSERT INTO cita_servicios (negocio_id, cita_id, servicio_id, precio) VALUES (?, ?, ?, ?)',
        [negocio, cita.insertId, s.id, s.precio],
      );
    }

    await conexion.commit();
    return { id: cita.insertId, clienteId };
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

// Citas de un día (fecha en hora de Ciudad de México) con cliente, barbero y servicios
export async function listarCitasDia(negocio, fecha) {
  const inicio = aUTC(fecha, '00:00');
  const fin = new Date(inicio.getTime() + 24 * 3600 * 1000);
  return consultarCitas(negocio, 'AND c.inicio >= ? AND c.inicio < ?', [aSQL(inicio), aSQL(fin)], 'c.inicio');
}

// Próximas citas desde este momento (sin canceladas ni no asistió)
export async function listarProximasCitas(negocio, limite = 20) {
  return consultarCitas(negocio, "AND c.inicio >= UTC_TIMESTAMP() AND c.estado NOT IN ('cancelada','no_asistio')", [], 'c.inicio', limite);
}

// Una cita con sus datos de edición (la fecha y hora se muestran en hora de Ciudad de México)
export async function obtenerCita(negocio, id) {
  const [cita] = await consultarCitas(negocio, 'AND c.id = ?', [id], 'c.inicio');
  return cita;
}

export async function cambiarEstadoCita(negocio, id, estado) {
  const [r] = await pool.query('UPDATE citas SET estado = ? WHERE negocio_id = ? AND id = ?', [estado, negocio, id]);
  return r.affectedRows > 0;
}

// Reprograma la cita y reemplaza sus servicios. La base revisa que el barbero no tenga otra cita encima.
export async function actualizarCita(negocio, id, { sucursal_id, barbero_id, fecha, hora, servicios, duracion }) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const inicio = aUTC(fecha, hora);
    const fin = new Date(inicio.getTime() + duracion * 60 * 1000);
    await conexion.query(
      'UPDATE citas SET sucursal_id = ?, barbero_id = ?, inicio = ?, fin = ? WHERE negocio_id = ? AND id = ?',
      [sucursal_id, barbero_id, aSQL(inicio), aSQL(fin), negocio, id],
    );
    await conexion.query('DELETE FROM cita_servicios WHERE negocio_id = ? AND cita_id = ?', [negocio, id]);
    for (const s of servicios) {
      await conexion.query(
        'INSERT INTO cita_servicios (negocio_id, cita_id, servicio_id, precio) VALUES (?, ?, ?, ?)',
        [negocio, id, s.id, s.precio],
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

async function consultarCitas(negocio, filtro, valores, orden, limite) {
  return consultar(
    `SELECT c.id, c.estado, c.origen, c.sucursal_id, c.cliente_id,
            DATE_FORMAT(DATE_SUB(c.inicio, INTERVAL ${DESFASE_HORAS} HOUR), '%Y-%m-%d') AS fecha,
            DATE_FORMAT(DATE_SUB(c.inicio, INTERVAL ${DESFASE_HORAS} HOUR), '%H:%i') AS hora,
            DATE_FORMAT(DATE_SUB(c.fin, INTERVAL ${DESFASE_HORAS} HOUR), '%H:%i') AS hora_fin,
            b.id AS barbero_id, b.nombre AS barbero,
            cl.nombre AS cliente, cl.telefono,
            s.nombre AS sucursal,
            GROUP_CONCAT(sv.id) AS servicio_ids,
            GROUP_CONCAT(sv.nombre ORDER BY sv.nombre SEPARATOR ', ') AS servicios
       FROM citas c
       JOIN barberos b ON b.negocio_id = c.negocio_id AND b.id = c.barbero_id
       JOIN clientes cl ON cl.negocio_id = c.negocio_id AND cl.id = c.cliente_id
       JOIN sucursales s ON s.negocio_id = c.negocio_id AND s.id = c.sucursal_id
       LEFT JOIN cita_servicios cs ON cs.negocio_id = c.negocio_id AND cs.cita_id = c.id
       LEFT JOIN servicios sv ON sv.negocio_id = cs.negocio_id AND sv.id = cs.servicio_id
      WHERE c.negocio_id = ? ${filtro}
      GROUP BY c.id
      ORDER BY ${orden}, b.nombre${limite ? ' LIMIT ' + Number(limite) : ''}`,
    [negocio, ...valores],
  );
}


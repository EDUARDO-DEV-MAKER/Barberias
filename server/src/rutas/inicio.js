// Datos del panel principal. Si la barbería no tiene citas, todo sale en cero o vacío.
import { Router } from 'express';
import { consultar } from '../db.js';
import { requerirSesion } from './auth.js';
import { requerirRol, ROLES_BARBERIA } from '../permisos.js';

// Zona de la barbería (centro de México, como en las vistas de la base de datos)
const DIA_HOY = "DATE(CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '-06:00'))";
const DIA_CITA = "DATE(CONVERT_TZ(c.inicio, '+00:00', '-06:00'))";

const router = Router();

router.get('/', requerirSesion, requerirRol(...ROLES_BARBERIA), async (req, res, next) => {
  try {
    const negocio = req.sesion.negocio_id;
    const vacio = {
      resumen: { clientesHoy: 0, reservasTotal: 0, reservasConfirmadas: 0, serviciosCompletados: 0 },
      proximas: [],
    };
    if (!negocio) return res.json(vacio);

    const [resumen] = await consultar(
      `SELECT
         COUNT(DISTINCT CASE WHEN c.estado NOT IN ('cancelada','no_asistio') THEN c.cliente_id END) AS clientesHoy,
         COUNT(CASE WHEN c.estado NOT IN ('cancelada','no_asistio') THEN 1 END) AS reservasTotal,
         COUNT(CASE WHEN c.estado = 'confirmada' THEN 1 END) AS reservasConfirmadas,
         COUNT(CASE WHEN c.estado = 'terminada' THEN 1 END) AS serviciosCompletados
       FROM citas c
      WHERE c.negocio_id = ? AND ${DIA_CITA} = ${DIA_HOY}`,
      [negocio],
    );

    const proximas = await consultar(
      `SELECT c.id,
              DATE_FORMAT(CONVERT_TZ(c.inicio, '+00:00', '-06:00'), '%H:%i') AS hora,
              cl.nombre AS cliente,
              b.nombre AS barbero,
              c.estado,
              GROUP_CONCAT(s.nombre ORDER BY s.nombre SEPARATOR ', ') AS servicios
         FROM citas c
         JOIN clientes cl ON cl.negocio_id = c.negocio_id AND cl.id = c.cliente_id
         JOIN barberos b ON b.negocio_id = c.negocio_id AND b.id = c.barbero_id
         LEFT JOIN cita_servicios cs ON cs.negocio_id = c.negocio_id AND cs.cita_id = c.id
         LEFT JOIN servicios s ON s.negocio_id = cs.negocio_id AND s.id = cs.servicio_id
        WHERE c.negocio_id = ? AND ${DIA_CITA} = ${DIA_HOY}
          AND c.inicio >= UTC_TIMESTAMP() - INTERVAL 1 HOUR
        GROUP BY c.id, cl.nombre, b.nombre
        ORDER BY c.inicio
        LIMIT 10`,
      [negocio],
    );

    res.json({ resumen: resumen ?? vacio.resumen, proximas });
  } catch (err) {
    next(err);
  }
});

export default router;

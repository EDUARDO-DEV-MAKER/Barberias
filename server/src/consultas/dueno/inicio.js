// Consultas del panel principal de la barbería (B01). Todas filtran por negocio_id.
import { consultar } from '../../db.js';

// Zona de la barbería (centro de México, como en las vistas de la base de datos)
const DIA_HOY = "DATE(CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '-06:00'))";
const DIA_CITA = "DATE(CONVERT_TZ(c.inicio, '+00:00', '-06:00'))";

// fecha: 'AAAA-MM-DD' en hora de la barbería; si no se envía, es hoy
export const resumenDelDia = async (negocio, fecha = null) => {
  const [resumen] = await consultar(
    `SELECT
       COUNT(DISTINCT CASE WHEN c.estado NOT IN ('cancelada','no_asistio') THEN c.cliente_id END) AS clientesHoy,
       COUNT(CASE WHEN c.estado NOT IN ('cancelada','no_asistio') THEN 1 END) AS reservasTotal,
       COUNT(CASE WHEN c.estado = 'confirmada' THEN 1 END) AS reservasConfirmadas,
       COUNT(CASE WHEN c.estado = 'terminada' THEN 1 END) AS serviciosCompletados
     FROM citas c
    WHERE c.negocio_id = ? AND ${DIA_CITA} = COALESCE(?, ${DIA_HOY})`,
    [negocio, fecha],
  );
  return resumen;
};

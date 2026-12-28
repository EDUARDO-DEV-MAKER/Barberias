// Consultas del módulo A24 · Ingresos del mes (tablero del administrador).
import { consultar } from '../../db.js';

export const resumenPlataforma = async () => {
  const [cifras] = await consultar(
    `SELECT (SELECT COUNT(*) FROM negocios) AS barberias,
            (SELECT COUNT(*) FROM usuarios) AS usuarios,
            (SELECT COUNT(*) FROM suscripciones WHERE vigente_hasta >= CURDATE()) AS suscripcionesVigentes`,
  );
  return cifras;
};

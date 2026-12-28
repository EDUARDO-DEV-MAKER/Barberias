// Vistas del administrador de la plataforma. Todas exigen es_admin_plataforma.
import { Router } from 'express';
import { consultar } from '../db.js';
import { requerirSesion } from './auth.js';
import { requerirAdmin } from '../permisos.js';

const router = Router();

router.get('/resumen', requerirSesion, requerirAdmin, async (req, res, next) => {
  try {
    const [cifras] = await consultar(
      `SELECT (SELECT COUNT(*) FROM negocios) AS barberias,
              (SELECT COUNT(*) FROM usuarios) AS usuarios,
              (SELECT COUNT(*) FROM suscripciones WHERE vigente_hasta >= CURDATE()) AS suscripcionesVigentes`,
    );
    res.json(cifras);
  } catch (err) {
    next(err);
  }
});

export default router;

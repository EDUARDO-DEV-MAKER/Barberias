// Panel principal de la barbería. Si no hay citas, todo sale en cero o vacío.
// Las consultas viven en consultas/dueno/inicio.js.
import { Router } from 'express';
import { requerirSesion } from './auth.js';
import { requerirRol, ROLES_BARBERIA } from '../permisos.js';
import { resumenDelDia, proximasDelDia } from '../consultas/dueno/inicio.js';

const router = Router();

const vacio = {
  resumen: { clientesHoy: 0, reservasTotal: 0, reservasConfirmadas: 0, serviciosCompletados: 0 },
  proximas: [],
};

router.get('/', requerirSesion, requerirRol(...ROLES_BARBERIA), async (req, res, next) => {
  try {
    const negocio = req.sesion.negocio_id;
    if (!negocio) return res.json(vacio);
    const [resumen, proximas] = await Promise.all([resumenDelDia(negocio), proximasDelDia(negocio)]);
    res.json({ resumen: resumen ?? vacio.resumen, proximas });
  } catch (err) {
    next(err);
  }
});

export default router;

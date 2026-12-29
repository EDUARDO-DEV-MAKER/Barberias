// Panel principal de la barbería. Si no hay citas, todo sale en cero o vacío.
// Las consultas viven en consultas/dueno/inicio.js.
import { Router } from 'express';
import { requerirSesion } from './auth.js';
import { requerirPermiso } from '../permisos.js';
import { resumenDelDia } from '../consultas/dueno/inicio.js';

const router = Router();

const vacio = {
  resumen: { clientesHoy: 0, reservasTotal: 0, reservasConfirmadas: 0, serviciosCompletados: 0 },
};

router.get('/', requerirSesion, requerirPermiso('inicio', 'ver'), async (req, res, next) => {
  try {
    const negocio = req.sesion.negocio_id;
    if (!negocio) return res.json(vacio);
    const fecha = req.query.fecha;
    if (fecha !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return res.status(400).json({ error: 'Fecha inválida.' });
    }
    const resumen = await resumenDelDia(negocio, fecha ?? null);
    res.json({ resumen: resumen ?? vacio.resumen });
  } catch (err) {
    next(err);
  }
});

export default router;

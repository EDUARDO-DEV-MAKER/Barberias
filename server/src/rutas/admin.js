// Rutas del administrador de la plataforma. Todas exigen es_admin_plataforma.
// Las consultas viven en consultas/admin/<módulo>.js.
import { Router } from 'express';
import { z } from 'zod';
import { requerirSesion } from './auth.js';
import { requerirAdmin } from '../permisos.js';
import * as planes from '../consultas/admin/planes.js';
import { resumenPlataforma } from '../consultas/admin/tablero.js';

const router = Router();
const soloAdmin = [requerirSesion, requerirAdmin];

// Tablero (A24)
router.get('/resumen', ...soloAdmin, async (req, res, next) => {
  try {
    res.json(await resumenPlataforma());
  } catch (err) {
    next(err);
  }
});

// Planes (A05). Borrar un plan lo desactiva: las barberías suscritas siguen apuntando a él.
const esquemaPlan = z.object({
  nombre: z.string().trim().min(2).max(60),
  precio_mensual: z.coerce.number().min(0).max(1000000),
  max_sucursales: z.coerce.number().int().min(1).max(100),
});

router.get('/planes', ...soloAdmin, async (req, res, next) => {
  try {
    res.json(await planes.listarPlanes());
  } catch (err) {
    next(err);
  }
});

router.post('/planes', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaPlan.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: 'Revisa nombre, precio y sucursales.' });
    res.status(201).json({ id: await planes.crearPlan(datos.data) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un plan con ese nombre.' });
    next(err);
  }
});

router.put('/planes/:id', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaPlan.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: 'Revisa nombre, precio y sucursales.' });
    if (!(await planes.actualizarPlan(req.params.id, datos.data))) {
      return res.status(404).json({ error: 'Plan no encontrado.' });
    }
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un plan con ese nombre.' });
    next(err);
  }
});

router.patch('/planes/:id/activo', ...soloAdmin, async (req, res, next) => {
  try {
    if (!(await planes.cambiarActivoPlan(req.params.id, req.body?.activo === true))) {
      return res.status(404).json({ error: 'Plan no encontrado.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/planes/:id', ...soloAdmin, async (req, res, next) => {
  try {
    const resultado = await planes.eliminarPlan(req.params.id);
    if (resultado === 'no_existe') return res.status(404).json({ error: 'Plan no encontrado.' });
    if (resultado === 'en_uso') {
      return res.status(409).json({ error: 'Este plan lo usan barberías o tiene historial. Desactívalo en su lugar.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

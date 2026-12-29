// Catálogo de servicios (B14). Ver: 'ver'. Crear y editar: 'todo'.
import { Router } from 'express';
import { z } from 'zod';
import { requerirSesion } from './auth.js';
import { requerirPermiso } from '../permisos.js';
import * as servicios from '../consultas/dueno/servicios.js';

const router = Router();

const esquema = z.object({
  nombre: z.string().trim().min(2, 'El nombre del servicio es obligatorio.').max(120),
  descripcion: z.string().trim().max(300).optional().or(z.literal('')),
  precio: z.coerce.number().min(0, 'El precio no puede ser negativo.').max(999999),
  duracion_min: z.coerce.number().int().min(5, 'La duración mínima es de 5 minutos.').max(480),
  activo: z.boolean().optional(),
});

const negocioDe = (req, res) => {
  if (!req.sesion.negocio_id) {
    res.status(400).json({ error: 'Tu cuenta no tiene una barbería asignada.' });
    return null;
  }
  return req.sesion.negocio_id;
};

router.get('/', requerirSesion, requerirPermiso('servicios', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (negocio) res.json(await servicios.listarServicios(negocio));
  } catch (err) {
    next(err);
  }
});

router.post('/', requerirSesion, requerirPermiso('servicios', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const datos = esquema.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    const id = await servicios.crearServicio(negocio, datos.data);
    res.status(201).json({ id });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requerirSesion, requerirPermiso('servicios', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const id = Number(req.params.id);
    const datos = esquema.safeParse({ activo: true, ...req.body });
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Servicio inválido.' });
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    if (!(await servicios.actualizarServicio(negocio, id, datos.data))) {
      return res.status(404).json({ error: 'El servicio no existe.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

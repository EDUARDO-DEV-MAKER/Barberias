// Equipo (B16, B17). Ver: 'ver'. Alta, edición y horarios: 'todo'.
import { Router } from 'express';
import { z } from 'zod';
import { requerirSesion } from './auth.js';
import { requerirPermiso } from '../permisos.js';
import * as equipo from '../consultas/dueno/equipo.js';

const router = Router();
const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/;

const esquemaBarbero = z.object({
  nombre: z.string().trim().min(2, 'El nombre del barbero es obligatorio.').max(120),
  telefono: z.string().trim().max(20).optional().or(z.literal('')),
  comision_pct: z.coerce.number().min(0).max(100),
  sucursales: z.array(z.coerce.number().int().positive()).min(1, 'Elige al menos una sucursal.'),
  servicios: z.array(z.coerce.number().int().positive()).default([]),
  activo: z.boolean().optional(),
});

const esquemaHorarios = z.object({
  horarios: z.array(z.object({
    sucursal_id: z.coerce.number().int().positive(),
    dia_semana: z.coerce.number().int().min(0).max(6),
    entra: z.string().regex(horaValida, 'Hora inválida.'),
    sale: z.string().regex(horaValida, 'Hora inválida.'),
  }).refine((h) => h.sale > h.entra, { message: 'La hora de salida debe ser después de la de entrada.' })),
});

const negocioDe = (req, res) => {
  if (!req.sesion.negocio_id) {
    res.status(400).json({ error: 'Tu cuenta no tiene una barbería asignada.' });
    return null;
  }
  return req.sesion.negocio_id;
};

router.get('/sucursales', requerirSesion, requerirPermiso('personal', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (negocio) res.json(await equipo.listarSucursales(negocio, req.sesion.rol === 'dueno' ? null : req.sesion.sucursal_id));
  } catch (err) {
    next(err);
  }
});

router.get('/', requerirSesion, requerirPermiso('personal', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (negocio) res.json(await equipo.listarEquipo(negocio));
  } catch (err) {
    next(err);
  }
});

router.post('/', requerirSesion, requerirPermiso('personal', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const datos = esquemaBarbero.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    const id = await equipo.guardarBarbero(negocio, null, datos.data);
    res.status(201).json({ id });
  } catch (err) {
    if (err.errno === 1452) return res.status(400).json({ error: 'Alguna sucursal o servicio no pertenece a esta barbería.' });
    next(err);
  }
});

router.put('/:id', requerirSesion, requerirPermiso('personal', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Barbero inválido.' });
    const datos = esquemaBarbero.safeParse({ activo: true, ...req.body });
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    if (!(await equipo.guardarBarbero(negocio, id, datos.data))) {
      return res.status(404).json({ error: 'El barbero no existe.' });
    }
    res.json({ ok: true });
  } catch (err) {
    // La base no deja quitar una sucursal donde el barbero ya tiene citas
    if (err.errno === 1451) return res.status(409).json({ error: 'Este barbero tiene citas en esa sucursal; no se puede quitar.' });
    if (err.errno === 1452) return res.status(400).json({ error: 'Alguna sucursal o servicio no pertenece a esta barbería.' });
    next(err);
  }
});

router.put('/:id/horarios', requerirSesion, requerirPermiso('personal', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Barbero inválido.' });
    const datos = esquemaHorarios.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    await equipo.reemplazarHorarios(negocio, id, datos.data.horarios);
    res.json({ ok: true });
  } catch (err) {
    if (err.errno === 1452) return res.status(400).json({ error: 'El barbero no trabaja en esa sucursal. Asígnale la sucursal primero.' });
    if (err.errno === 1644) return res.status(409).json({ error: err.sqlMessage });
    next(err);
  }
});

export default router;

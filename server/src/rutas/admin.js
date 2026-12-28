// Vistas del administrador de la plataforma. Todas exigen es_admin_plataforma.
import { Router } from 'express';
import { consultar } from '../db.js';
import { requerirSesion } from './auth.js';
import { requerirAdmin } from '../permisos.js';
import { z } from 'zod';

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

// ---- CRUD de planes ----
// Borrar un plan lo desactiva: las barberías suscritas siguen apuntando a él.
const esquemaPlan = z.object({
  nombre: z.string().trim().min(2).max(60),
  precio_mensual: z.coerce.number().min(0).max(1000000),
  max_sucursales: z.coerce.number().int().min(1).max(100),
});

const soloAdmin = [requerirSesion, requerirAdmin];

router.get('/planes', ...soloAdmin, async (req, res, next) => {
  try {
    const planes = await consultar(
      `SELECT p.id, p.nombre, p.precio_mensual, p.max_sucursales, p.activo,
              (SELECT COUNT(*) FROM suscripciones s WHERE s.plan_id = p.id) AS barberias
         FROM planes p
        ORDER BY p.precio_mensual, p.id`,
    );
    res.json(planes);
  } catch (err) {
    next(err);
  }
});

router.post('/planes', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaPlan.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: 'Revisa nombre, precio y sucursales.' });
    const { nombre, precio_mensual, max_sucursales } = datos.data;
    const resultado = await consultar(
      'INSERT INTO planes (nombre, precio_mensual, max_sucursales, activo) VALUES (?, ?, ?, 1)',
      [nombre, precio_mensual, max_sucursales],
    );
    res.status(201).json({ id: resultado.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un plan con ese nombre.' });
    next(err);
  }
});

router.put('/planes/:id', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaPlan.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: 'Revisa nombre, precio y sucursales.' });
    const { nombre, precio_mensual, max_sucursales } = datos.data;
    const resultado = await consultar(
      'UPDATE planes SET nombre = ?, precio_mensual = ?, max_sucursales = ? WHERE id = ?',
      [nombre, precio_mensual, max_sucursales, req.params.id],
    );
    if (!resultado.affectedRows) return res.status(404).json({ error: 'Plan no encontrado.' });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un plan con ese nombre.' });
    next(err);
  }
});

router.patch('/planes/:id/activo', ...soloAdmin, async (req, res, next) => {
  try {
    const activo = req.body?.activo === true ? 1 : 0;
    const resultado = await consultar('UPDATE planes SET activo = ? WHERE id = ?', [activo, req.params.id]);
    if (!resultado.affectedRows) return res.status(404).json({ error: 'Plan no encontrado.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

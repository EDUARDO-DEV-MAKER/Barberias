// Agenda de la barbería: nueva cita. Ver la agenda requiere 'ver' en el módulo agenda;
// crear una cita requiere 'todo' (un barbero con 'propio' no agenda para otros).
import { Router } from 'express';
import { z } from 'zod';
import { requerirSesion } from './auth.js';
import { requerirPermiso } from '../permisos.js';
import * as agenda from '../consultas/dueno/agenda.js';

const router = Router();
const fechaValida = /^\d{4}-\d{2}-\d{2}$/;
const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/;

const negocioDe = (req, res) => {
  if (!req.sesion.negocio_id) {
    res.status(400).json({ error: 'Tu cuenta no tiene una barbería asignada.' });
    return null;
  }
  return req.sesion.negocio_id;
};

router.get('/opciones', requerirSesion, requerirPermiso('agenda', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    res.json(await agenda.opcionesNuevaCita(negocio, req.sesion.rol === 'dueno' ? null : req.sesion.sucursal_id));
  } catch (err) {
    next(err);
  }
});

const esquemaDisponibles = z.object({
  barbero: z.coerce.number().int().positive(),
  sucursal: z.coerce.number().int().positive(),
  fecha: z.string().regex(fechaValida, 'Fecha inválida.'),
  servicios: z.string().regex(/^\d+(,\d+)*$/, 'Elige al menos un servicio.'),
});

router.get('/disponibles', requerirSesion, requerirPermiso('agenda', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const datos = esquemaDisponibles.safeParse(req.query);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    const ids = datos.data.servicios.split(',').map(Number);
    const plan = await agenda.servicioParaCita(negocio, datos.data.barbero, ids);
    if (plan.error) return res.status(400).json({ error: plan.error });
    const horas = await agenda.horasDisponibles(negocio, {
      barbero: datos.data.barbero,
      sucursal: datos.data.sucursal,
      fecha: datos.data.fecha,
      duracion: plan.duracion,
    });
    res.json({ horas, duracion: plan.duracion });
  } catch (err) {
    next(err);
  }
});

const esquemaCita = z
  .object({
    sucursal_id: z.coerce.number().int().positive(),
    barbero_id: z.coerce.number().int().positive(),
    cliente_id: z.coerce.number().int().positive().optional(),
    nuevo_cliente: z
      .object({
        nombre: z.string().trim().min(2, 'El nombre del cliente es obligatorio.').max(120),
        telefono: z.string().trim().max(20).optional().or(z.literal('')),
      })
      .optional(),
    fecha: z.string().regex(fechaValida, 'Fecha inválida.'),
    hora: z.string().regex(horaValida, 'Hora inválida.'),
    servicios: z.array(z.coerce.number().int().positive()).min(1, 'Elige al menos un servicio.').max(10),
  })
  .refine((d) => d.cliente_id || d.nuevo_cliente, { message: 'Elige un cliente o registra uno nuevo.', path: ['cliente_id'] });

// Citas de un día (por defecto hoy en Ciudad de México)
const esquemaListado = z.object({
  fecha: z.string().regex(fechaValida, 'Fecha inválida.').optional(),
  proximas: z.enum(['1']).optional(),
});

router.get('/citas', requerirSesion, requerirPermiso('agenda', 'ver'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const datos = esquemaListado.safeParse(req.query);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    if (datos.data.proximas) return res.json(await agenda.listarProximasCitas(negocio));
    const hoy = new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10);
    res.json(await agenda.listarCitasDia(negocio, datos.data.fecha ?? hoy));
  } catch (err) {
    next(err);
  }
});

router.post('/citas', requerirSesion, requerirPermiso('agenda', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const datos = esquemaCita.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    const d = datos.data;

    const plan = await agenda.servicioParaCita(negocio, d.barbero_id, d.servicios);
    if (plan.error) return res.status(400).json({ error: plan.error });

    // Revisa que el horario siga libre justo antes de guardar
    const libres = await agenda.horasDisponibles(negocio, {
      barbero: d.barbero_id,
      sucursal: d.sucursal_id,
      fecha: d.fecha,
      duracion: plan.duracion,
    });
    if (!libres.includes(d.hora)) {
      return res.status(409).json({ error: 'Ese horario ya no está disponible. Elige otra hora o fecha.' });
    }

    const cita = await agenda.crearCita(negocio, {
      ...d,
      duracion: plan.duracion,
      servicios: plan.servicios,
    });
    res.status(201).json(cita);
  } catch (err) {
    // Mensajes de la base: choque de horario o suscripción vencida
    if (err.errno === 1644) return res.status(409).json({ error: err.sqlMessage });
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe un cliente con ese teléfono.' });
    if (err.errno === 1452) return res.status(400).json({ error: 'Algún dato de la cita no existe en la barbería (barbero, sucursal o servicio).' });
    if (err.errno === 1048) return res.status(400).json({ error: 'Falta un dato obligatorio para la cita.' });
    next(err);
  }
});

const esquemaEdicion = z.object({
  sucursal_id: z.coerce.number().int().positive(),
  barbero_id: z.coerce.number().int().positive(),
  fecha: z.string().regex(fechaValida, 'Fecha inválida.'),
  hora: z.string().regex(horaValida, 'Hora inválida.'),
  servicios: z.array(z.coerce.number().int().positive()).min(1, 'Elige al menos un servicio.').max(10),
});

router.put('/citas/:id', requerirSesion, requerirPermiso('agenda', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Cita inválida.' });
    const datos = esquemaEdicion.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: datos.error.issues[0].message });
    const d = datos.data;

    const actual = await agenda.obtenerCita(negocio, id);
    if (!actual) return res.status(404).json({ error: 'La cita no existe.' });
    if (['cancelada', 'no_asistio', 'terminada'].includes(actual.estado)) {
      return res.status(409).json({ error: 'Esta cita ya no se puede editar.' });
    }

    const plan = await agenda.servicioParaCita(negocio, d.barbero_id, d.servicios);
    if (plan.error) return res.status(400).json({ error: plan.error });

    // Si cambió el horario, revisa que siga libre (la cita actual no cuenta contra sí misma)
    const mismoHorario = actual.barbero_id === d.barbero_id && actual.sucursal_id === d.sucursal_id
      && actual.fecha === d.fecha && actual.hora === d.hora;
    if (!mismoHorario) {
      const libres = await agenda.horasDisponibles(negocio, {
        barbero: d.barbero_id, sucursal: d.sucursal_id, fecha: d.fecha, duracion: plan.duracion,
      });
      if (!libres.includes(d.hora)) {
        return res.status(409).json({ error: 'Ese horario no está disponible. Elige otra hora o fecha.' });
      }
    }

    await agenda.actualizarCita(negocio, id, { ...d, duracion: plan.duracion, servicios: plan.servicios });
    res.json({ ok: true });
  } catch (err) {
    if (err.errno === 1644) return res.status(409).json({ error: err.sqlMessage });
    if (err.errno === 1452) return res.status(400).json({ error: 'Algún dato de la cita no existe en la barbería.' });
    next(err);
  }
});

const estados = ['pendiente', 'confirmada', 'en_servicio', 'terminada', 'cancelada', 'no_asistio'];

router.patch('/citas/:id/estado', requerirSesion, requerirPermiso('agenda', 'todo'), async (req, res, next) => {
  try {
    const negocio = negocioDe(req, res);
    if (!negocio) return;
    const id = Number(req.params.id);
    const estado = z.enum(estados).safeParse(req.body?.estado);
    if (!Number.isInteger(id) || id <= 0 || !estado.success) return res.status(400).json({ error: 'Datos inválidos.' });
    if (!(await agenda.cambiarEstadoCita(negocio, id, estado.data))) {
      return res.status(404).json({ error: 'La cita no existe.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

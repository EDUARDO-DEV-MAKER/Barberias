// Rutas del administrador de la plataforma. Todas exigen es_admin_plataforma.
// Las consultas viven en consultas/admin/<módulo>.js.
import { Router } from 'express';
import { z } from 'zod';
import { requerirSesion } from './auth.js';
import { requerirAdmin } from '../permisos.js';
import * as matriz from '../consultas/admin/permisos.js';
import * as planes from '../consultas/admin/planes.js';
import * as barberias from '../consultas/admin/barberias.js';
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

// Barberías (A01–A03)
const esquemaBarberia = z.object({
  nombre: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,80}$/, 'Solo letras minúsculas, números y guiones.'),
  telefono: z.string().trim().max(20).optional().or(z.literal('')),
  plan_id: z.coerce.number().int().positive(),
});
// Sucursal opcional: vacío = todas las sucursales
const sucursalOpcional = z
  .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v === '' || v == null ? null : Number(v)));

const esquemaMiembro = z
  .object({
    nombre: z.string().trim().min(2).max(120),
    correo: z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Revisa el correo.'),
    clave: z.string().min(10, 'La contraseña inicial debe tener al menos 10 caracteres.').max(200),
    rol: z.enum(['dueno', 'encargado', 'recepcion', 'barbero']),
    sucursal_id: sucursalOpcional,
  })
  .refine((d) => d.rol !== 'encargado' || d.sucursal_id, {
    message: 'Un encargado debe tener una sucursal asignada.',
    path: ['sucursal_id'],
  });

const errorDeValidacion = (res, datos) =>
  res.status(400).json({ error: datos.error.issues[0]?.message ?? 'Revisa los datos.' });

router.get('/barberias', ...soloAdmin, async (req, res, next) => {
  try {
    const [lista, miembros, sucursales] = await Promise.all([
      barberias.listarBarberias(),
      barberias.listarMiembros(),
      barberias.listarSucursales(),
    ]);
    res.json(
      lista.map((b) => ({
        ...b,
        usuarios: miembros.filter((m) => m.negocio_id === b.id),
        sucursalesLista: sucursales.filter((s) => s.negocio_id === b.id),
      })),
    );
  } catch (err) {
    next(err);
  }
});

router.post('/barberias', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaBarberia.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    const repetido = await barberias.datosRepetidos(datos.data);
    if (repetido) return res.status(409).json({ error: repetido });
    res.status(201).json({ id: await barberias.crearBarberia(datos.data) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe una barbería con ese nombre o enlace.' });
    if (err.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({ error: 'El plan elegido no existe.' });
    next(err);
  }
});

router.put('/barberias/:id', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaBarberia.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    const repetido = await barberias.datosRepetidos(datos.data, Number(req.params.id));
    if (repetido) return res.status(409).json({ error: repetido });
    if (!(await barberias.actualizarBarberia(req.params.id, datos.data))) {
      return res.status(404).json({ error: 'Barbería no encontrada.' });
    }
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe una barbería con ese nombre o enlace.' });
    next(err);
  }
});

router.patch('/barberias/:id/suspension', ...soloAdmin, async (req, res, next) => {
  try {
    if (!(await barberias.suspenderBarberia(req.params.id, req.body?.suspendida === true))) {
      return res.status(404).json({ error: 'Barbería no encontrada.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/barberias/:id', ...soloAdmin, async (req, res, next) => {
  try {
    const resultado = await barberias.eliminarBarberia(req.params.id);
    if (resultado === 'no_existe') return res.status(404).json({ error: 'Barbería no encontrada.' });
    if (resultado === 'en_uso') {
      return res.status(409).json({ error: 'Esta barbería ya tiene datos (citas, ventas o usuarios). Suspéndela en su lugar.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/barberias/:id/miembros', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaMiembro.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    if (datos.data.sucursal_id && !(await barberias.sucursalDeBarberia(req.params.id, datos.data.sucursal_id))) {
      return res.status(400).json({ error: 'Esa sucursal no pertenece a esta barbería.' });
    }
    res.status(201).json({ usuarioId: await barberias.agregarMiembro(req.params.id, datos.data) });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Esa persona ya está en esta barbería.' });
    next(err);
  }
});

router.delete('/barberias/:id/miembros/:usuarioId', ...soloAdmin, async (req, res, next) => {
  try {
    if (!(await barberias.quitarMiembro(req.params.id, req.params.usuarioId))) {
      return res.status(404).json({ error: 'Esa persona no está en la barbería.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

const esquemaSucursal = z.object({ nombre: z.string().trim().min(2).max(80) });
const esquemaEdicionMiembro = z
  .object({
    nombre: z.string().trim().min(2).max(120),
    correo: z.string().trim().toLowerCase().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Revisa el correo.'),
    rol: z.enum(['dueno', 'encargado', 'recepcion', 'barbero']),
    sucursal_id: sucursalOpcional,
  })
  .refine((d) => d.rol !== 'encargado' || d.sucursal_id, {
    message: 'Un encargado debe tener una sucursal asignada.',
    path: ['sucursal_id'],
  });

router.post('/barberias/:id/sucursales', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaSucursal.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    res.status(201).json({ id: await barberias.crearSucursal(req.params.id, datos.data.nombre) });
  } catch (err) {
    // 1644: el trigger del plan no permite más sucursales
    if (err.errno === 1644 || err.sqlState === '45000') {
      return res.status(409).json({ error: 'El plan de esta barbería no permite más sucursales. Cambia el plan para agregar.' });
    }
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe una sucursal con ese nombre.' });
    next(err);
  }
});

router.put('/barberias/:id/sucursales/:sucursalId', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaSucursal.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    if (!(await barberias.renombrarSucursal(req.params.id, req.params.sucursalId, datos.data.nombre))) {
      return res.status(404).json({ error: 'Sucursal no encontrada.' });
    }
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya existe una sucursal con ese nombre.' });
    next(err);
  }
});

router.delete('/barberias/:id/sucursales/:sucursalId', ...soloAdmin, async (req, res, next) => {
  try {
    const resultado = await barberias.eliminarSucursal(req.params.id, req.params.sucursalId);
    if (resultado === 'no_existe') return res.status(404).json({ error: 'Sucursal no encontrada.' });
    if (resultado === 'en_uso') {
      return res.status(409).json({ error: 'La sucursal tiene barberos o citas asignadas. Muévelos antes de eliminarla.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.put('/barberias/:id/miembros/:usuarioId', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaEdicionMiembro.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    if (datos.data.sucursal_id && !(await barberias.sucursalDeBarberia(req.params.id, datos.data.sucursal_id))) {
      return res.status(400).json({ error: 'Esa sucursal no pertenece a esta barbería.' });
    }
    const resultado = await barberias.actualizarMiembro(req.params.id, req.params.usuarioId, datos.data);
    if (resultado === 'compartida') {
      return res.status(409).json({ error: 'Esta cuenta tiene acceso a otra barbería. Para cambiar su correo o nombre, crea una cuenta nueva para esta barbería.' });
    }
    if (!resultado) return res.status(404).json({ error: 'Esa persona no está en la barbería.' });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ese correo ya está registrado con otra cuenta.' });
    next(err);
  }
});

// Matriz de permisos por rol (A14)
const esquemaCambios = z.object({
  cambios: z
    .array(
      z.object({
        rol: z.enum(matriz.ROLES),
        modulo: z.enum(matriz.MODULOS.map((m) => m.clave)),
        nivel: z.enum(matriz.NIVELES),
      }),
    )
    .max(200),
});

router.get('/permisos', ...soloAdmin, async (req, res, next) => {
  try {
    res.json(await matriz.listarMatriz());
  } catch (err) {
    next(err);
  }
});

router.put('/permisos', ...soloAdmin, async (req, res, next) => {
  try {
    const datos = esquemaCambios.safeParse(req.body);
    if (!datos.success) return errorDeValidacion(res, datos);
    await matriz.guardarMatriz(datos.data.cambios);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

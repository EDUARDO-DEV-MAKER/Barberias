import { permisosDeRol } from '../consultas/comun/permisos.js';
// Inicio y cierre de sesión. La sesión vive en la tabla `sesiones` y en una cookie httpOnly.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { consultar } from '../db.js';
import { huellaToken, nuevoToken, verificarClave } from '../seguridad.js';

export const COOKIE_SESION = 'sesion';
const HORAS_SESION = 12;
const esProduccion = process.env.NODE_ENV === 'production';

const esquemaLogin = z.object({
  correo: z.string().trim().toLowerCase().email().max(190),
  clave: z.string().min(1).max(200),
});

export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.' },
});

export function leerCookie(cabecera, nombre) {
  const partes = String(cabecera ?? '').split(';');
  for (const parte of partes) {
    const [clave, ...valor] = parte.trim().split('=');
    if (clave === nombre) return decodeURIComponent(valor.join('='));
  }
  return null;
}

const cookieSesion = (valor, maxAge) =>
  `${COOKIE_SESION}=${valor}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${esProduccion ? '; Secure' : ''}`;

// Revisa la cookie, confirma que la sesión siga viva y deja los datos en req.sesion
export async function requerirSesion(req, res, next) {
  try {
    const token = leerCookie(req.headers.cookie, COOKIE_SESION);
    if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar' });

    const [sesion] = await consultar(
      `SELECT s.id, s.negocio_id, u.id AS usuario_id, u.nombre, u.correo, u.activo,
              u.es_admin_plataforma, m.rol, m.sucursal_id, n.nombre AS negocio
         FROM sesiones s
         JOIN usuarios u ON u.id = s.usuario_id
         LEFT JOIN miembros m ON m.negocio_id = s.negocio_id AND m.usuario_id = s.usuario_id
         LEFT JOIN negocios n ON n.id = s.negocio_id
        WHERE s.token_hash = ? AND s.cerrada_en IS NULL AND s.expira_en > UTC_TIMESTAMP()`,
      [huellaToken(token)],
    );
    if (!sesion || !sesion.activo) {
      return res.status(401).json({ error: 'Tu sesión venció. Vuelve a entrar.' });
    }

    await consultar('UPDATE sesiones SET ultima_actividad = UTC_TIMESTAMP() WHERE id = ?', [sesion.id]);
    req.sesion = sesion;
    next();
  } catch (err) {
    next(err);
  }
}

// Forma pública de la sesión: nunca incluye el hash de la contraseña ni el token
const respuestaSesion = (s) => ({
  usuario: {
    nombre: s.nombre,
    correo: s.correo,
    rol: s.rol ?? (s.es_admin_plataforma ? 'administrador' : null),
    esAdmin: Boolean(s.es_admin_plataforma),
  },
  negocio: s.negocio_id ? { id: s.negocio_id, nombre: s.negocio } : null,
});

const router = Router();

router.post('/login', limiteLogin, async (req, res, next) => {
  try {
    const datos = esquemaLogin.safeParse(req.body);
    if (!datos.success) return res.status(400).json({ error: 'Revisa el correo y la contraseña.' });
    const { correo, clave } = datos.data;

    const [usuario] = await consultar(
      'SELECT id, nombre, correo, password_hash, activo, es_admin_plataforma FROM usuarios WHERE correo = ?',
      [correo],
    );
    const claveCorrecta = usuario ? await verificarClave(clave, usuario.password_hash) : false;
    const entra = Boolean(usuario && usuario.activo && claveCorrecta);

    const ip = req.ip ?? null;
    const equipo = String(req.get('user-agent') ?? '').slice(0, 200) || null;
    await consultar(
      'INSERT INTO accesos (usuario_id, correo, exitoso, ip, equipo) VALUES (?, ?, ?, ?, ?)',
      [usuario?.id ?? null, correo, entra ? 1 : 0, ip, equipo],
    );

    // Mismo mensaje sea cual sea la causa, para no revelar qué correos existen
    if (!entra) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

    const [miembro] = await consultar(
      'SELECT negocio_id, rol FROM miembros WHERE usuario_id = ? ORDER BY negocio_id LIMIT 1',
      [usuario.id],
    );
    const token = nuevoToken();
    await consultar(
      `INSERT INTO sesiones (usuario_id, negocio_id, token_hash, ip, equipo, expira_en)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL ? HOUR)`,
      [usuario.id, miembro?.negocio_id ?? null, huellaToken(token), ip, equipo, HORAS_SESION],
    );

    res.setHeader('Set-Cookie', cookieSesion(token, HORAS_SESION * 3600));
    const [sesion] = await consultar(
      `SELECT u.nombre, u.correo, u.es_admin_plataforma, m.rol, n.id AS negocio_id, n.nombre AS negocio
         FROM usuarios u
         LEFT JOIN miembros m ON m.usuario_id = u.id AND m.negocio_id = ?
         LEFT JOIN negocios n ON n.id = m.negocio_id
        WHERE u.id = ?`,
      [miembro?.negocio_id ?? 0, usuario.id],
    );
    res.json(respuestaSesion(sesion));
  } catch (err) {
    next(err);
  }
});

router.get('/sesion', requerirSesion, (req, res) => {
  res.json(respuestaSesion(req.sesion));
});

// Barberías a las que pertenece la cuenta (para cambiar de una a otra)
router.get('/barberias', requerirSesion, async (req, res, next) => {
  try {
    const lista = await consultar(
      `SELECT n.id, n.nombre, m.rol FROM miembros m JOIN negocios n ON n.id = m.negocio_id
        WHERE m.usuario_id = ? ORDER BY n.nombre`,
      [req.sesion.usuario_id],
    );
    res.json(lista);
  } catch (err) {
    next(err);
  }
});

// Cambia la barbería activa de la sesión, solo si la cuenta pertenece a ella
router.post('/barberia', requerirSesion, async (req, res, next) => {
  try {
    const id = Number(req.body?.negocio_id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Barbería inválida.' });
    const [miembro] = await consultar(
      'SELECT negocio_id FROM miembros WHERE usuario_id = ? AND negocio_id = ?',
      [req.sesion.usuario_id, id],
    );
    if (!miembro) return res.status(403).json({ error: 'Tu cuenta no pertenece a esa barbería.' });
    await consultar('UPDATE sesiones SET negocio_id = ? WHERE id = ?', [id, req.sesion.id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Permisos del rol de la sesión: { modulo: nivel }
router.get('/permisos', requerirSesion, async (req, res, next) => {
  try {
    res.json(await permisosDeRol(req.sesion.rol));
  } catch (err) {
    next(err);
  }
});

router.post('/salir', async (req, res, next) => {
  try {
    const token = leerCookie(req.headers.cookie, COOKIE_SESION);
    if (token) {
      await consultar(
        'UPDATE sesiones SET cerrada_en = UTC_TIMESTAMP() WHERE token_hash = ? AND cerrada_en IS NULL',
        [huellaToken(token)],
      );
    }
    res.setHeader('Set-Cookie', cookieSesion('', 0));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

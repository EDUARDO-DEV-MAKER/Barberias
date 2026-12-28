// Crea una barbería con su dueño, suscripción y sucursal inicial.
// Uso (desde la carpeta server):
//   node scripts/crear-negocio.js --correo dueno@ejemplo.com --clave "una-clave-larga" \
//        --nombre "Juan Pérez" --negocio "Tres Lobos" --slug tres-lobos --plan Plus
import { pool, consultar } from '../src/db.js';
import { crearHashClave } from '../src/seguridad.js';

const argumentos = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]]);
    return pares;
  }, []),
);

const requeridos = ['correo', 'clave', 'nombre', 'negocio', 'slug'];
const faltan = requeridos.filter((c) => !argumentos[c]);
if (faltan.length) {
  console.error(`Faltan datos: ${faltan.map((c) => `--${c}`).join(', ')}`);
  process.exit(1);
}
if (argumentos.clave.length < 10) {
  console.error('La contraseña debe tener al menos 10 caracteres.');
  process.exit(1);
}

const correo = argumentos.correo.trim().toLowerCase();
const plan = argumentos.plan ?? 'Plus';

try {
  const [planRow] = await consultar('SELECT id FROM planes WHERE nombre = ?', [plan]);
  if (!planRow) throw new Error(`No existe el plan "${plan}". Revisa la tabla planes.`);

  const [existe] = await consultar('SELECT id FROM usuarios WHERE correo = ?', [correo]);
  if (existe) throw new Error(`Ya existe un usuario con el correo ${correo}.`);

  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [neg] = await conexion.query(
      'INSERT INTO negocios (nombre, slug) VALUES (?, ?)',
      [argumentos.negocio, argumentos.slug],
    );
    const negocioId = neg.insertId;

    await conexion.query(
      'INSERT INTO suscripciones (negocio_id, plan_id, vigente_hasta) VALUES (?, ?, CURDATE() + INTERVAL 1 YEAR)',
      [negocioId, planRow.id],
    );
    await conexion.query(
      'INSERT INTO sucursales (negocio_id, nombre) VALUES (?, ?)',
      [negocioId, 'Principal'],
    );
    await conexion.query('INSERT INTO reglas_citas (negocio_id) VALUES (?)', [negocioId]);

    const hash = await crearHashClave(argumentos.clave);
    const [usr] = await conexion.query(
      'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
      [argumentos.nombre, correo, hash],
    );
    await conexion.query(
      "INSERT INTO miembros (negocio_id, usuario_id, rol) VALUES (?, ?, 'dueno')",
      [negocioId, usr.insertId],
    );
    await conexion.commit();
    console.log(`Listo. Barbería "${argumentos.negocio}" creada con plan ${plan}.`);
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

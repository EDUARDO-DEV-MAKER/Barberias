// Da de alta a una persona con acceso a una barbería existente (recepción, encargado o barbero).
// Uso (desde la carpeta server):
//   node scripts/agregar-usuario.js --correo recepcion@ejemplo.com --clave "una-clave-larga" \
//        --nombre "Ana López" --slug tres-lobos --rol recepcion
import { pool, consultar } from '../src/db.js';
import { crearHashClave } from '../src/seguridad.js';

const ROLES = ['encargado', 'recepcion', 'barbero'];

const argumentos = Object.fromEntries(
  process.argv.slice(2).reduce((pares, valor, i, lista) => {
    if (valor.startsWith('--')) pares.push([valor.slice(2), lista[i + 1]]);
    return pares;
  }, []),
);

const requeridos = ['correo', 'clave', 'nombre', 'slug', 'rol'];
const faltan = requeridos.filter((c) => !argumentos[c]);
if (faltan.length) {
  console.error(`Faltan datos: ${faltan.map((c) => `--${c}`).join(', ')}`);
  process.exit(1);
}
if (!ROLES.includes(argumentos.rol)) {
  console.error(`El rol debe ser uno de: ${ROLES.join(', ')}. (El dueño se crea con crear-negocio.js)`);
  process.exit(1);
}
if (argumentos.clave.length < 10) {
  console.error('La contraseña debe tener al menos 10 caracteres.');
  process.exit(1);
}

const correo = argumentos.correo.trim().toLowerCase();

try {
  const [negocio] = await consultar('SELECT id, nombre FROM negocios WHERE slug = ?', [argumentos.slug]);
  if (!negocio) throw new Error(`No existe una barbería con slug "${argumentos.slug}".`);

  const hash = await crearHashClave(argumentos.clave);
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const [usuario] = await conexion.query(
      'INSERT INTO usuarios (nombre, correo, password_hash) VALUES (?, ?, ?)',
      [argumentos.nombre, correo, hash],
    );
    await conexion.query(
      'INSERT INTO miembros (negocio_id, usuario_id, rol) VALUES (?, ?, ?)',
      [negocio.id, usuario.insertId, argumentos.rol],
    );
    await conexion.commit();
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
  console.log(`Listo: ${correo} entra a ${negocio.nombre} como ${argumentos.rol}.`);
} catch (err) {
  console.error(err.code === 'ER_DUP_ENTRY' ? 'Ya existe un usuario con ese correo.' : err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

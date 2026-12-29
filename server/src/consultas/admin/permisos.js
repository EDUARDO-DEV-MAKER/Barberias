// Consultas de la matriz de permisos (A14). Solo las usa el administrador.
import { consultar, pool } from '../../db.js';

// Módulos del sistema, en el orden de la hoja Permisos del Excel
export const MODULOS = [
  { clave: 'inicio', nombre: 'Inicio', grupo: 'barberia' },
  { clave: 'agenda', nombre: 'Agenda y citas', grupo: 'barberia' },
  { clave: 'clientes', nombre: 'Clientes', grupo: 'barberia' },
  { clave: 'servicios', nombre: 'Servicios', grupo: 'barberia' },
  { clave: 'personal', nombre: 'Barberos y personal', grupo: 'barberia' },
  { clave: 'caja', nombre: 'Caja y ventas', grupo: 'barberia' },
  { clave: 'comisiones', nombre: 'Comisiones', grupo: 'barberia' },
  { clave: 'inventario', nombre: 'Inventario', grupo: 'barberia' },
  { clave: 'reportes', nombre: 'Reportes', grupo: 'barberia' },
  { clave: 'sucursales', nombre: 'Varias sucursales', grupo: 'barberia' },
  { clave: 'configuracion', nombre: 'Configuración', grupo: 'barberia' },
  { clave: 'mensualidades', nombre: 'Mensualidades', grupo: 'plataforma' },
  { clave: 'usuarios_conectados', nombre: 'Usuarios conectados', grupo: 'plataforma' },
  { clave: 'usuarios_accesos', nombre: 'Usuarios y accesos', grupo: 'plataforma' },
  { clave: 'barberias_planes', nombre: 'Barberías y planes', grupo: 'plataforma' },
];
export const ROLES = ['dueno', 'encargado', 'recepcion', 'barbero'];
export const NIVELES = ['ninguno', 'propio', 'ver', 'todo'];

export const listarMatriz = async () => ({
  modulos: MODULOS,
  roles: ROLES,
  niveles: NIVELES,
  celdas: await consultar('SELECT rol, modulo, nivel FROM rol_permisos'),
});

// Guarda varios cambios de una vez. Todo o nada.
export async function guardarMatriz(cambios) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    for (const { rol, modulo, nivel } of cambios) {
      await conexion.query('UPDATE rol_permisos SET nivel = ? WHERE rol = ? AND modulo = ?', [nivel, rol, modulo]);
    }
    await conexion.commit();
  } catch (err) {
    await conexion.rollback();
    throw err;
  } finally {
    conexion.release();
  }
}

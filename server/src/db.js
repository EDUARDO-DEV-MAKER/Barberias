import mysql from 'mysql2/promise';

// Lee el archivo .env. En la nube no existe, porque las variables las da el proveedor.
try {
  process.loadEnvFile();
} catch {
  console.log('Sin archivo .env');
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PUERTO),
  user: process.env.DB_USUARIO,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NOMBRE,
  timezone: 'Z',
  dateStrings: ['DATE'],
  decimalNumbers: true,
  // Solo para desarrollo local (MySQL 8 con autenticación caching_sha2). En producción va apagado.
  allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production',
});

export const consultar = async (sql, datos = []) => (await pool.query(sql, datos))[0];
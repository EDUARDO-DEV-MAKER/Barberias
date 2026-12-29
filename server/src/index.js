import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { consultar } from './db.js';
import authRutas from './rutas/auth.js';
import inicioRutas from './rutas/inicio.js';
import adminRutas from './rutas/admin.js';
import agendaRutas from './rutas/agenda.js';
import serviciosRutas from './rutas/servicios.js';
import equipoRutas from './rutas/equipo.js';

// ORIGENES: lista separada por comas de los sitios que pueden llamar a la API.
// Si no se define, se usa el puerto por defecto de Vite para desarrollo.
const origenes = (process.env.ORIGENES ?? 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const app = express();
app.set('trust proxy', 1);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(helmet());
app.use(cors({ origin: origenes, credentials: true }));
app.use(express.json({ limit: '100kb' }));

app.get('/salud', async (req, res) => {
  const planes = await consultar('SELECT nombre, precio_mensual FROM planes');
  res.json({ ok: true, planes });
});

app.use('/api/auth', authRutas);
app.use('/api/inicio', inicioRutas);
app.use('/api/admin', adminRutas);
app.use('/api/agenda', agendaRutas);
app.use('/api/servicios', serviciosRutas);
app.use('/api/equipo', equipoRutas);

app.use((err, req, res, next) => {
  console.error(err);
  // En desarrollo se muestra el detalle del error para depurarlo; en producción no.
  const detalle = process.env.NODE_ENV !== 'production' ? err.sqlMessage ?? err.message : undefined;
  res.status(500).json({ error: 'Ocurrió un error', ...(detalle && { detalle }) });
});

const puerto = process.env.PUERTO ?? 3000;
app.listen(puerto, async () => {
  console.log(`API lista en http://localhost:${puerto}`);
  try {
    await consultar('SELECT 1');
    console.log('\x1b[32mConectado a MySQL\x1b[0m');
  } catch (err) {
    console.log(`\x1b[31mNo se pudo conectar a MySQL: ${err.message}\x1b[0m`);
  }
});

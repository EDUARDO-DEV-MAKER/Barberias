import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { consultar } from './db.js';

const app = express();
app.use(morgan('dev'));
app.use(helmet());
app.use(cors({ origin: process.env.ORIGENES.split(',') }));
app.use(express.json());

app.get('/salud', async (req, res) => {
  const planes = await consultar('SELECT nombre, precio_mensual FROM planes');
  res.json({ ok: true, planes });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error' });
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
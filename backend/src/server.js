import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { initOracle } from './db/oracle.js';
import { initMongo } from './db/mongo.js';
import { authRequired } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';

import authRoutes from './routes/auth.routes.js';
import productosRoutes from './routes/productos.routes.js';
import subastasRoutes from './routes/subastas.routes.js';
import transaccionesRoutes from './routes/transacciones.routes.js';
import specsRoutes from './routes/specs.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, servicio: 'chileremates-api' });
});

app.use('/api/auth', authRoutes);

app.use('/api/productos', authRequired, productosRoutes);
app.use('/api/subastas', authRequired, subastasRoutes);
app.use('/api/transacciones', authRequired, transaccionesRoutes);
app.use('/api/specs', authRequired, specsRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
app.use(errorHandler);

async function start() {
  try {
    await initOracle();
    await initMongo();
    console.log('Conexiones Oracle y MongoDB establecidas.');
  } catch (err) {
    console.error('No se pudo conectar a las bases de datos:', err.message);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`API ChileRemates en http://localhost:${env.port}`);
  });
}

start();

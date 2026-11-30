import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { authRouter } from './auth.js';
import { tasksRouter } from './tasks.js';

export function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '16kb' }));
  app.get('/api/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ status: connected ? 'OK' : 'unavailable' });
  });
  app.use('/api/auth', authRouter(config));
  app.use('/api/tasks', tasksRouter(config));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  if (config.production) {
    const clientPath = fileURLToPath(new URL('../../client/dist/', import.meta.url));
    app.use(express.static(clientPath));
    app.get('/{*path}', (_req, res) => res.sendFile(`${clientPath}/index.html`));
  }
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed')
      return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err.type === 'entity.too.large')
      return res.status(413).json({ error: 'Request body is too large.' });
    if (err.code === 11000)
      return res.status(409).json({ error: 'An account with this email already exists.' });
    if (err.name === 'ValidationError' || err.name === 'CastError')
      return res.status(400).json({ error: 'Invalid request data.' });
    console.error('Request failed:', err.name);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}

import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import {HOST, PORT} from './server/config.ts';
import authRoutes from './server/routes/authRoutes.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import academicRoutes from './server/routes/academicRoutes.ts';
import examPortalRoutes from './server/routes/examPortalRoutes.ts';
import {seedIfEmpty} from './server/services/seedService.ts';

async function bootstrap() {
  seedIfEmpty();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '5mb'}));

  app.use('/api/auth', authRoutes);
  app.use('/api', adminRoutes);
  app.use('/api', academicRoutes);
  app.use('/api', examPortalRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({error: 'API route not found.'});
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const ngAllowedHosts = (process.env.NG_ALLOWED_HOSTS || '')
      .split(',')

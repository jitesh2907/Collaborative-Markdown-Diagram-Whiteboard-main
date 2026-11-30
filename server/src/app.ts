import express from 'express';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import dotenv from 'dotenv';
import { db } from './db/index.js';
import documentsRouter from './routes/documents.js';
import snapshotsRouter from './routes/snapshots.js';
import templatesRouter from './routes/templates.js';

dotenv.config();

export interface CreateAppOptions {
  serveStatic?: boolean;
}

/**
 * Creates the Express application shared between the standalone Node/WebSocket
 * server and the Vercel serverless API entrypoint.
 */
export function createApp(options: CreateAppOptions = {}): express.Express {
  const { serveStatic = false } = options;
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Ensure DB is initialized lazily in serverless environments
  app.use('/api', async (_req, res, next) => {
    try {
      await db.init();
      next();
    } catch (err) {
      console.error('[App] Database initialization failed:', err);
      res.status(500).json({ error: 'Database initialization failed' });
    }
  });

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'MermaidFlow Collaborative Engine',
      timestamp: new Date().toISOString(),
    });
  });

  // REST Routes
  app.use('/api/documents', documentsRouter);
  app.use('/api/documents/:docId/snapshots', snapshotsRouter);
  app.use('/api/templates', templatesRouter);

  if (serveStatic) {
    const clientDistPath = path.resolve(process.cwd(), '../client/dist');
    const localClientDistPath = path.resolve(process.cwd(), 'client/dist');
    const distPath = fs.existsSync(clientDistPath)
      ? clientDistPath
      : fs.existsSync(localClientDistPath)
      ? localClientDistPath
      : null;

    if (distPath) {
      console.log(`[Static] Serving frontend static assets from: ${distPath}`);
      app.use(express.static(distPath));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
          return next();
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  return app;
}

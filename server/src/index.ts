import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import { db } from './db/index.js';
import documentsRouter from './routes/documents.js';
import snapshotsRouter from './routes/snapshots.js';
import templatesRouter from './routes/templates.js';
import { setupYjsPersistence, utils } from './websocket/yjsHandler.js';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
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

// Serve compiled frontend in production or if client/dist exists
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

const server = http.createServer(app);

// Initialize Yjs WebSocket Server
const wss = new WebSocketServer({ noServer: true });

wss.on('connection', (ws, req) => {
  // Extract room/docId from request url
  // Supports /ws/doc/:doc_id OR /ws?room=:doc_id
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let docName = '';

  const pathMatch = url.pathname.match(/\/ws\/doc\/([^/?]+)/);
  if (pathMatch && pathMatch[1]) {
    docName = pathMatch[1];
  } else if (url.searchParams.get('room')) {
    docName = url.searchParams.get('room')!;
  } else {
    // Fallback: strip leading /ws/ or /
    docName = url.pathname.replace(/^\/(ws\/)?/, '') || 'default';
  }

  console.log(`[WebSocket] Client connected for room: "${docName}"`);
  utils.setupWSConnection(ws, req, { docName, gc: true });
});

// Upgrade HTTP connection to WebSocket
server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/ws')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

async function start() {
  await db.init();
  setupYjsPersistence();

  server.listen(port, () => {
    console.log(`🚀 Collaborative Whiteboard Server listening on http://localhost:${port}`);
    console.log(`📡 WebSocket CRDT relay active at ws://localhost:${port}/ws/doc/:doc_id`);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

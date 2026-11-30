import http from 'http';
import { WebSocketServer } from 'ws';
import { db } from './db/index.js';
import { createApp } from './app.js';
import { getYjsUtils, setupYjsPersistence } from './websocket/yjsHandler.js';

const app = createApp({ serveStatic: !process.env.VERCEL });

async function start() {
  const port = process.env.PORT || 3001;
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
    getYjsUtils().setupWSConnection(ws, req, { docName, gc: true });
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

  await db.init();
  setupYjsPersistence();

  server.listen(port, () => {
    console.log(`🚀 Collaborative Whiteboard Server listening on http://localhost:${port}`);
    console.log(`📡 WebSocket CRDT relay active at ws://localhost:${port}/ws/doc/:doc_id`);
  });
}

if (!process.env.VERCEL) {
  start().catch((err) => {
    console.error('Fatal startup error:', err);
    process.exit(1);
  });
}

export default app;

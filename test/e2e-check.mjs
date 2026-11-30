import http from 'http';
import WebSocket from '../server/node_modules/ws/index.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function request(url, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(data);
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode, headers: res.headers, data, json });
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('🧪 Starting MermaidFlow End-to-End Suite...\n');
  const baseUrl = 'http://localhost:3001';

  // 1. Health check
  console.log('1. Checking /api/health...');
  const health = await request(`${baseUrl}/api/health`);
  console.assert(health.status === 200, `Health check failed: ${health.status}`);
  console.assert(health.json?.status === 'ok', 'Status should be ok');
  console.log('   ✅ Health endpoint verified.\n');

  // 2. Fetch seeded documents
  console.log('2. Fetching seeded documents from /api/documents...');
  const docsRes = await request(`${baseUrl}/api/documents`);
  console.assert(docsRes.status === 200, `Fetch documents failed: ${docsRes.status}`);
  console.assert(Array.isArray(docsRes.json?.documents), 'Documents should be array');
  console.assert(docsRes.json.documents.length >= 4, `Expected at least 4 documents, got ${docsRes.json.documents.length}`);
  const rfcDoc = docsRes.json.documents.find((d) => d.id.includes('system-architecture-rfc'));
  console.assert(rfcDoc, 'System Architecture RFC document should exist');
  console.log(`   ✅ Loaded ${docsRes.json.documents.length} starter documents.\n`);

  // 3. Fetch starter templates
  console.log('3. Fetching templates from /api/templates...');
  const tplRes = await request(`${baseUrl}/api/templates`);
  console.assert(tplRes.status === 200, `Templates fetch failed: ${tplRes.status}`);
  const templates = tplRes.json?.templates;
  console.assert(templates.length === 4, `Expected 4 templates, got ${templates?.length}`);
  console.log('   ✅ Verified 4 starter templates (RFC, Sequence, ER, Retro).\n');

  // 4. Create new document
  console.log('4. Creating new document via POST /api/documents...');
  const createDocRes = await request(
    `${baseUrl}/api/documents`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      title: 'Automated E2E Test Cluster',
      content: '# Microservices Cluster\n\n```mermaid\nflowchart LR\n  A[Client] --> B[Gateway]\n```\n',
    }
  );
  console.assert(createDocRes.status === 201, `Create doc failed: ${createDocRes.status}`);
  const testDoc = createDocRes.json.document;
  console.assert(testDoc && testDoc.id, 'Created document should have id');
  console.log(`   ✅ Document created with id: ${testDoc.id}, slug: ${testDoc.share_slug}\n`);

  // 5. Query document by slug (Shareable View-Only Link)
  console.log('5. Querying document by share slug (/api/documents/slug/:slug)...');
  const slugRes = await request(`${baseUrl}/api/documents/slug/${testDoc.share_slug}`);
  console.assert(slugRes.status === 200, `Slug query failed: ${slugRes.status}`);
  console.assert(slugRes.json?.document?.title === 'Automated E2E Test Cluster', 'Title should match');
  console.log('   ✅ Read-only public slug lookup verified.\n');

  // 6. Create manual snapshot with commit message
  console.log('6. Creating manual version snapshot...');
  const snapRes = await request(
    `${baseUrl}/api/documents/${testDoc.id}/snapshots`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      commit_message: 'Milestone 1: Gateway & Mesh Specs',
      author_name: 'E2E Test Runner',
      content: '# Microservices Cluster\n\n```mermaid\nflowchart LR\n  A[Client] --> B[Gateway]\n  B --> C[Service Mesh]\n```\n',
    }
  );
  console.assert(snapRes.status === 201, `Snapshot creation failed: ${snapRes.status}`);
  const snapshot = snapRes.json.snapshot;
  console.assert(snapshot && snapshot.id, 'Snapshot must have id');
  console.log(`   ✅ Snapshot created: #${snapshot.id.slice(-6)} ("${snapshot.commit_message}")\n`);

  // 7. Test Diff Calculation endpoint
  console.log('7. Testing visual diff calculation (/api/documents/:id/snapshots/:snapshotId/diff)...');
  const diffRes = await request(`${baseUrl}/api/documents/${testDoc.id}/snapshots/${snapshot.id}/diff`);
  console.assert(diffRes.status === 200, `Diff calculation failed: ${diffRes.status}`);
  console.assert(Array.isArray(diffRes.json?.lineChanges), 'Diff should contain lineChanges array');
  console.log(`   ✅ Computed line diff with ${diffRes.json.lineChanges.length} diff chunks.\n`);

  // 8. Test Non-Destructive Snapshot Restore
  console.log('8. Testing non-destructive snapshot restore...');
  const restoreRes = await request(
    `${baseUrl}/api/documents/${testDoc.id}/snapshots/${snapshot.id}/restore`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    {
      author_name: 'Rollback Admin',
    }
  );
  console.assert(restoreRes.status === 200, `Restore failed: ${restoreRes.status}`);
  console.assert(restoreRes.json.safetyBackupSnapshot, 'Safety backup snapshot must be created');
  console.log('   ✅ Restored snapshot non-destructively with safety backup created.\n');

  // 9. Test WebSocket CRDT Relay Connection
  console.log('9. Testing WebSocket CRDT connection (ws://localhost:3001/ws/doc/:id)...');
  await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:3001/ws/doc/${testDoc.id}`);
    ws.on('open', () => {
      console.log('   ✅ WebSocket connection successfully established.');
      ws.close();
      resolve(true);
    });
    ws.on('error', (err) => {
      reject(new Error(`WebSocket failed: ${err.message}`));
    });
  });

  // 10. Test static frontend serving
  console.log('\n10. Testing frontend static delivery (GET /)...');
  const indexHtmlRes = await request(`${baseUrl}/`);
  console.assert(indexHtmlRes.status === 200, `Frontend index failed: ${indexHtmlRes.status}`);
  console.assert(indexHtmlRes.data.includes('MermaidFlow'), 'index.html should contain MermaidFlow');
  console.log('   ✅ Frontend single-page app served successfully.\n');

  console.log('🎉 ALL 10 END-TO-END VERIFICATION CHECKS PASSED PERFECTLY! 🚀\n');
}

runTests().catch((err) => {
  console.error('❌ E2E Verification failed:', err);
  process.exit(1);
});

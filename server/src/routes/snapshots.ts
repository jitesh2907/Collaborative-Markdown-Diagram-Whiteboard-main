import { Router } from 'express';
import { db } from '../db/index.js';
import { pushContentToRoom } from '../websocket/yjsHandler.js';
import * as diff from 'diff';

const router = Router({ mergeParams: true });

// GET all snapshots for a document
router.get('/', async (req, res) => {
  try {
    const { docId } = req.params as { docId: string };
    const snapshots = await db.getSnapshots(docId);
    res.json({ snapshots });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST create a manual version snapshot ("Save Version" with commit message)
router.post('/', async (req, res) => {
  try {
    const { docId } = req.params as { docId: string };
    const { commit_message, author_name, author_id, content } = req.body;

    const doc = await db.getDocumentById(docId);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }

    const snapshotContent = content !== undefined ? content : doc.content;
    const snapId = 'snap_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);

    const newSnapshot = await db.createSnapshot({
      id: snapId,
      document_id: docId,
      content: snapshotContent,
      author_id: author_id || 'user_default',
      author_name: author_name || 'Architect',
      label: 'manual',
      commit_message: commit_message || 'Manual snapshot checkpoint',
    });

    res.status(201).json({ snapshot: newSnapshot });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET snapshot by ID
router.get('/:snapshotId', async (req, res) => {
  try {
    const { snapshotId } = req.params as { snapshotId: string };
    const snapshot = await db.getSnapshotById(snapshotId);
    if (!snapshot) {
      res.status(404).json({ error: 'Snapshot not found' });
      return;
    }
    res.json({ snapshot });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET line diff between historical snapshot and current document
router.get('/:snapshotId/diff', async (req, res) => {
  try {
    const { docId, snapshotId } = req.params as { docId: string; snapshotId: string };
    const doc = await db.getDocumentById(docId);
    const snapshot = await db.getSnapshotById(snapshotId);

    if (!doc || !snapshot) {
      res.status(404).json({ error: 'Document or snapshot not found' });
      return;
    }

    // Compare snapshot (older/historical) against current document (newer)
    const lineChanges = diff.diffLines(snapshot.content, doc.content);
    const unifiedPatch = diff.createTwoFilesPatch(
      `Snapshot #${snapshot.id.slice(-6)} (${snapshot.label})`,
      `Current Document (${doc.title})`,
      snapshot.content,
      doc.content,
      new Date(snapshot.created_at).toLocaleString(),
      new Date(doc.updated_at).toLocaleString()
    );

    res.json({
      snapshotId: snapshot.id,
      snapshotLabel: snapshot.label,
      snapshotTime: snapshot.created_at,
      docTitle: doc.title,
      docUpdatedAt: doc.updated_at,
      lineChanges,
      unifiedPatch,
      oldContent: snapshot.content,
      newContent: doc.content,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST restore snapshot (Non-destructive rollback)
router.post('/:snapshotId/restore', async (req, res) => {
  try {
    const { docId, snapshotId } = req.params as { docId: string; snapshotId: string };
    const { author_name, author_id } = req.body;

    const result = await db.restoreSnapshot(docId, snapshotId, author_id, author_name);
    if (!result) {
      res.status(404).json({ error: 'Failed to restore snapshot. Document or snapshot missing.' });
      return;
    }

    // Push the restored content across the active WebSocket room so all connected tabs sync immediately!
    await pushContentToRoom(docId, result.restoredDocument.content);

    res.json({
      message: 'Snapshot restored successfully with safety backup.',
      document: result.restoredDocument,
      safetyBackupSnapshot: result.backupSnapshot,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

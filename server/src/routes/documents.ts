import { Router } from 'express';
import { db } from '../db/index.js';
import { STARTER_TEMPLATES } from '../db/templates.js';

const router = Router();

// GET all documents
router.get('/', async (req, res) => {
  try {
    const docs = await db.getDocuments();
    res.json({ documents: docs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET document by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await db.getDocumentById(id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ document: doc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET document by share slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const doc = await db.getDocumentBySlug(slug);
    if (!doc) {
      res.status(404).json({ error: 'Document not found with slug' });
      return;
    }
    res.json({ document: doc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST create document (optionally from template)
router.post('/', async (req, res) => {
  try {
    const { title, template_id, content, permissions } = req.body;
    let initialContent = content || '# Untitled Architecture Doc\n\n```mermaid\nflowchart TD\n    A[Start] --> B[Processing]\n    B --> C[Result]\n```\n';

    if (template_id) {
      const tpl = STARTER_TEMPLATES.find(t => t.id === template_id);
      if (tpl) {
        initialContent = tpl.content;
      }
    }

    const docId = 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const slug = (title ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'doc') + '-' + Math.random().toString(36).substring(2, 6);

    const newDoc = await db.createDocument({
      id: docId,
      title: title || 'Untitled Architecture Doc',
      share_slug: slug,
      permissions: permissions || 'edit',
      content: initialContent,
    });

    // Create initial baseline snapshot
    await db.createSnapshot({
      id: 'snap_' + docId + '_init',
      document_id: docId,
      content: initialContent,
      author_name: 'Document Creator',
      label: 'milestone',
      commit_message: 'Initial document creation',
    });

    res.status(201).json({ document: newDoc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update document
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, permissions } = req.body;
    const updated = await db.updateDocument(id, { title, content, permissions });
    if (!updated) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ document: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE document
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db.deleteDocument(id);
    if (!deleted) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ success: true, message: 'Document deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

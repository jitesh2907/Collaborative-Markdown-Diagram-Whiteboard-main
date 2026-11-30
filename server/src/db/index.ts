import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Pool } from 'pg';
import { STARTER_TEMPLATES } from './templates.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface User {
  id: string;
  display_name: string;
  avatar_color: string;
  session_token?: string;
  created_at: string;
}

export interface Document {
  id: string;
  title: string;
  owner_id?: string;
  share_slug: string;
  permissions: 'edit' | 'view';
  content: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentSnapshot {
  id: string;
  document_id: string;
  content: string;
  author_id?: string;
  author_name: string;
  label: 'auto' | 'milestone' | 'manual' | 'restore_backup';
  commit_message: string;
  created_at: string;
}

export interface DocumentUpdate {
  id: number;
  document_id: string;
  update_data: string; // base64
  created_at: string;
}

interface LocalDatabase {
  users: User[];
  documents: Document[];
  snapshots: DocumentSnapshot[];
  updates: DocumentUpdate[];
}

export class DatabaseService {
  private pgPool: Pool | null = null;
  private isPostgres = false;
  private initPromise: Promise<void> | null = null;
  private localDbPath: string;
  private localData: LocalDatabase = {
    users: [],
    documents: [],
    snapshots: [],
    updates: [],
  };

  constructor() {
    const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
    let dataDir = isServerless
      ? path.join(os.tmpdir(), '.data')
      : path.resolve(process.cwd(), '.data');

    try {
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
    } catch {
      dataDir = path.join(os.tmpdir(), '.data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
    }
    this.localDbPath = path.join(dataDir, 'db.json');
  }

  async init(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.performInit().catch((err) => {
        this.initPromise = null;
        throw err;
      });
    }
    return this.initPromise;
  }

  private resolveSchemaPath(): string | null {
    const candidates = [
      path.resolve(__dirname, 'schema.sql'),
      path.resolve(process.cwd(), 'server/dist/db/schema.sql'),
      path.resolve(process.cwd(), 'server/src/db/schema.sql'),
      path.resolve(process.cwd(), 'src/db/schema.sql'),
    ];
    return candidates.find((candidate) => fs.existsSync(candidate)) || null;
  }

  private async performInit(): Promise<void> {
    const dbUrl = process.env.DATABASE_URL;
    if (dbUrl) {
      try {
        console.log('[DB] Connecting to PostgreSQL at', dbUrl.split('@')[1] || dbUrl);
        this.pgPool = new Pool({ connectionString: dbUrl });
        const client = await this.pgPool.connect();
        try {
          const schemaPath = this.resolveSchemaPath();
          if (schemaPath) {
            const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
            await client.query(schemaSql);
          }
          this.isPostgres = true;
          console.log('[DB] PostgreSQL initialized successfully.');
        } finally {
          client.release();
        }
      } catch (err) {
        console.warn('[DB] PostgreSQL connection failed, falling back to embedded local storage:', (err as Error).message);
        this.pgPool = null;
        this.isPostgres = false;
      }
    }

    if (!this.isPostgres) {
      this.loadLocalData();
      console.log('[DB] Embedded local persistent database initialized at:', this.localDbPath);
    }

    await this.seedInitialData();
  }

  private loadLocalData(): void {
    if (fs.existsSync(this.localDbPath)) {
      try {
        const raw = fs.readFileSync(this.localDbPath, 'utf-8');
        this.localData = JSON.parse(raw);
        if (!this.localData.users) this.localData.users = [];
        if (!this.localData.documents) this.localData.documents = [];
        if (!this.localData.snapshots) this.localData.snapshots = [];
        if (!this.localData.updates) this.localData.updates = [];
      } catch (e) {
        console.error('[DB] Failed to read local db, reinitializing:', e);
      }
    }
  }

  private saveLocalData(): void {
    if (this.isPostgres) return;
    try {
      fs.writeFileSync(this.localDbPath, JSON.stringify(this.localData, null, 2), 'utf-8');
    } catch (e) {
      console.error('[DB] Failed to save local db:', e);
    }
  }

  private async seedInitialData(): Promise<void> {
    const defaultUser = await this.getUser('user_default');
    if (!defaultUser) {
      await this.createUser({
        id: 'user_default',
        display_name: 'Lead Architect',
        avatar_color: '#6366f1',
        session_token: 'sess_' + Math.random().toString(36).substring(2, 10),
      });
    }

    const docs = await this.getDocuments();
    if (docs.length === 0) {
      console.log('[DB] Seeding starter documents...');
      for (const tpl of STARTER_TEMPLATES) {
        const docId = 'doc_' + tpl.id;
        const slug = tpl.id;
        await this.createDocument({
          id: docId,
          title: tpl.title,
          owner_id: 'user_default',
          share_slug: slug,
          permissions: 'edit',
          content: tpl.content,
        });

        // Add initial baseline snapshot
        await this.createSnapshot({
          id: 'snap_' + docId + '_v1',
          document_id: docId,
          content: tpl.content,
          author_id: 'user_default',
          author_name: 'Lead Architect',
          label: 'milestone',
          commit_message: 'Initial project boilerplate & Mermaid baseline',
        });
      }
    }
  }

  // User Methods
  async getUser(id: string): Promise<User | null> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('SELECT * FROM users WHERE id = $1', [id]);
      return res.rows[0] || null;
    }
    return this.localData.users.find(u => u.id === id) || null;
  }

  async createUser(user: { id: string; display_name: string; avatar_color: string; session_token?: string }): Promise<User> {
    const newUser: User = {
      ...user,
      created_at: new Date().toISOString(),
    };
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query(
        'INSERT INTO users (id, display_name, avatar_color, session_token, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [newUser.id, newUser.display_name, newUser.avatar_color, newUser.session_token || null, newUser.created_at]
      );
      return res.rows[0];
    }
    this.localData.users.push(newUser);
    this.saveLocalData();
    return newUser;
  }

  // Document Methods
  async getDocuments(): Promise<Document[]> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('SELECT * FROM documents ORDER BY updated_at DESC');
      return res.rows;
    }
    return [...this.localData.documents].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }

  async getDocumentById(id: string): Promise<Document | null> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('SELECT * FROM documents WHERE id = $1', [id]);
      return res.rows[0] || null;
    }
    return this.localData.documents.find(d => d.id === id) || null;
  }

  async getDocumentBySlug(slug: string): Promise<Document | null> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('SELECT * FROM documents WHERE share_slug = $1', [slug]);
      return res.rows[0] || null;
    }
    return this.localData.documents.find(d => d.share_slug === slug) || null;
  }

  async createDocument(doc: {
    id: string;
    title: string;
    owner_id?: string;
    share_slug: string;
    permissions?: 'edit' | 'view';
    content: string;
  }): Promise<Document> {
    const now = new Date().toISOString();
    const newDoc: Document = {
      id: doc.id,
      title: doc.title,
      owner_id: doc.owner_id || 'user_default',
      share_slug: doc.share_slug,
      permissions: doc.permissions || 'edit',
      content: doc.content,
      created_at: now,
      updated_at: now,
    };
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query(
        `INSERT INTO documents (id, title, owner_id, share_slug, permissions, content, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [newDoc.id, newDoc.title, newDoc.owner_id, newDoc.share_slug, newDoc.permissions, newDoc.content, now, now]
      );
      return res.rows[0];
    }
    this.localData.documents.unshift(newDoc);
    this.saveLocalData();
    return newDoc;
  }

  async updateDocument(id: string, updates: { title?: string; content?: string; permissions?: 'edit' | 'view' }): Promise<Document | null> {
    const now = new Date().toISOString();
    if (this.isPostgres && this.pgPool) {
      const fields: string[] = ['updated_at = $2'];
      const values: any[] = [id, now];
      let idx = 3;
      if (updates.title !== undefined) {
        fields.push(`title = $${idx++}`);
        values.push(updates.title);
      }
      if (updates.content !== undefined) {
        fields.push(`content = $${idx++}`);
        values.push(updates.content);
      }
      if (updates.permissions !== undefined) {
        fields.push(`permissions = $${idx++}`);
        values.push(updates.permissions);
      }
      const q = `UPDATE documents SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
      const res = await this.pgPool.query(q, values);
      return res.rows[0] || null;
    }

    const doc = this.localData.documents.find(d => d.id === id);
    if (!doc) return null;
    if (updates.title !== undefined) doc.title = updates.title;
    if (updates.content !== undefined) doc.content = updates.content;
    if (updates.permissions !== undefined) doc.permissions = updates.permissions;
    doc.updated_at = now;
    this.saveLocalData();
    return doc;
  }

  async deleteDocument(id: string): Promise<boolean> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('DELETE FROM documents WHERE id = $1', [id]);
      return (res.rowCount ?? 0) > 0;
    }
    const idx = this.localData.documents.findIndex(d => d.id === id);
    if (idx === -1) return false;
    this.localData.documents.splice(idx, 1);
    this.localData.snapshots = this.localData.snapshots.filter(s => s.document_id !== id);
    this.localData.updates = this.localData.updates.filter(u => u.document_id !== id);
    this.saveLocalData();
    return true;
  }

  // Snapshot Methods
  async getSnapshots(docId: string): Promise<DocumentSnapshot[]> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query(
        'SELECT * FROM document_snapshots WHERE document_id = $1 ORDER BY created_at DESC',
        [docId]
      );
      return res.rows;
    }
    return this.localData.snapshots
      .filter(s => s.document_id === docId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  async getSnapshotById(snapshotId: string): Promise<DocumentSnapshot | null> {
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query('SELECT * FROM document_snapshots WHERE id = $1', [snapshotId]);
      return res.rows[0] || null;
    }
    return this.localData.snapshots.find(s => s.id === snapshotId) || null;
  }

  async createSnapshot(snapshot: {
    id: string;
    document_id: string;
    content: string;
    author_id?: string;
    author_name?: string;
    label: 'auto' | 'milestone' | 'manual' | 'restore_backup';
    commit_message?: string;
  }): Promise<DocumentSnapshot> {
    const now = new Date().toISOString();
    const newSnap: DocumentSnapshot = {
      id: snapshot.id,
      document_id: snapshot.document_id,
      content: snapshot.content,
      author_id: snapshot.author_id || 'user_default',
      author_name: snapshot.author_name || 'Anonymous',
      label: snapshot.label,
      commit_message: snapshot.commit_message || '',
      created_at: now,
    };
    if (this.isPostgres && this.pgPool) {
      const res = await this.pgPool.query(
        `INSERT INTO document_snapshots (id, document_id, content, author_id, author_name, label, commit_message, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [newSnap.id, newSnap.document_id, newSnap.content, newSnap.author_id, newSnap.author_name, newSnap.label, newSnap.commit_message, now]
      );
      return res.rows[0];
    }
    this.localData.snapshots.unshift(newSnap);
    this.saveLocalData();
    return newSnap;
  }

  async restoreSnapshot(
    docId: string,
    snapshotId: string,
    authorId?: string,
    authorName?: string
  ): Promise<{ restoredDocument: Document; backupSnapshot: DocumentSnapshot } | null> {
    const currentDoc = await this.getDocumentById(docId);
    const targetSnapshot = await this.getSnapshotById(snapshotId);
    if (!currentDoc || !targetSnapshot) return null;

    // 1. Safety first: Create non-destructive backup snapshot of current state
    const backupId = 'snap_backup_' + Date.now();
    const backupSnapshot = await this.createSnapshot({
      id: backupId,
      document_id: docId,
      content: currentDoc.content,
      author_id: authorId || 'user_default',
      author_name: authorName || 'Safety Backup',
      label: 'restore_backup',
      commit_message: `Automatic pre-restore backup before rolling back to snapshot #${snapshotId.slice(-6)}`,
    });

    // 2. Restore document content
    const restoredDoc = await this.updateDocument(docId, {
      content: targetSnapshot.content,
    });

    if (!restoredDoc) return null;
    return { restoredDocument: restoredDoc, backupSnapshot };
  }

  // Update Log (CRDT deltas)
  async saveUpdate(docId: string, updateData: Uint8Array): Promise<void> {
    const base64Data = Buffer.from(updateData).toString('base64');
    if (this.isPostgres && this.pgPool) {
      await this.pgPool.query(
        'INSERT INTO document_updates (document_id, update_data, created_at) VALUES ($1, $2, $3)',
        [docId, Buffer.from(updateData), new Date().toISOString()]
      );
      return;
    }
    this.localData.updates.push({
      id: this.localData.updates.length + 1,
      document_id: docId,
      update_data: base64Data,
      created_at: new Date().toISOString(),
    });
    this.saveLocalData();
  }
}

export const db = new DatabaseService();

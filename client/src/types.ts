export interface UserPresence {
  name: string;
  color: string;
  cursor?: {
    line: number;
    ch: number;
  };
  selection?: {
    anchor: number;
    head: number;
  };
  clientId?: number;
}

export interface DocumentData {
  id: string;
  title: string;
  owner_id?: string;
  share_slug: string;
  permissions: 'edit' | 'view';
  content: string;
  created_at: string;
  updated_at: string;
}

export interface SnapshotData {
  id: string;
  document_id: string;
  content: string;
  author_id?: string;
  author_name: string;
  label: 'auto' | 'milestone' | 'manual' | 'restore_backup';
  commit_message: string;
  created_at: string;
}

export interface DiffResult {
  snapshotId: string;
  snapshotLabel: string;
  snapshotTime: string;
  docTitle: string;
  docUpdatedAt: string;
  lineChanges: Array<{
    value: string;
    added?: boolean;
    removed?: boolean;
    count?: number;
  }>;
  unifiedPatch: string;
  oldContent: string;
  newContent: string;
}

export interface TemplateData {
  id: string;
  title: string;
  description: string;
  category: string;
  content: string;
}

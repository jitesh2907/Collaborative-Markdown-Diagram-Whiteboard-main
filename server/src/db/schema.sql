-- PostgreSQL Schema for Collaborative Markdown & Diagram Whiteboard

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    display_name VARCHAR(255) NOT NULL,
    avatar_color VARCHAR(32) NOT NULL DEFAULT '#6366f1',
    session_token VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    share_slug VARCHAR(64) UNIQUE NOT NULL,
    permissions VARCHAR(32) DEFAULT 'edit', -- 'edit' or 'view'
    content TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_snapshots (
    id VARCHAR(64) PRIMARY KEY,
    document_id VARCHAR(64) NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    author_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(255) DEFAULT 'Anonymous',
    label VARCHAR(32) NOT NULL DEFAULT 'auto', -- 'auto', 'milestone', 'manual', 'restore_backup'
    commit_message VARCHAR(255) DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS document_updates (
    id BIGSERIAL PRIMARY KEY,
    document_id VARCHAR(64) NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    update_data BYTEA NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_snapshots_doc_id ON document_snapshots(document_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_updates_doc_id ON document_updates(document_id);
CREATE INDEX IF NOT EXISTS idx_docs_slug ON documents(share_slug);

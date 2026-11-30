# 🎨 MermaidFlow Studio

> **Real-Time Collaborative Markdown & Diagram Whiteboard**  
> Engineered with deterministic CRDT synchronization, zero-flicker live Mermaid rendering, graceful syntax error recovery, automated version snapshots with visual diffing, and an offline-ready export pipeline.
>
> 🌐 **Live Demo:** [https://collaborative-markdown-diagram-whit.vercel.app/](https://collaborative-markdown-diagram-whit.vercel.app/)

---

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://collaborative-markdown-diagram-whit.vercel.app/)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.3-61dafb?logo=react&logoColor=black)
![CodeMirror](https://img.shields.io/badge/CodeMirror-6-black?logoColor=white)
![Mermaid](https://img.shields.io/badge/Mermaid.js-11.4-ff3670?logo=mermaid&logoColor=white)
![Yjs](https://img.shields.io/badge/CRDT-Yjs-orange)
![WebSocket](https://img.shields.io/badge/Real--Time-WebSockets-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-purple)

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Browser Workspace (React + CodeMirror 6)"]
        Editor["📝 CodeMirror 6 Markdown Editor\n(Slash Commands & Keymaps)"]
        Preview["👁️ Live Preview Pane\n(GFM Tables & Tasklists)"]
        Renderer["⚡ Mermaid Live Renderer\n(Zero-Flicker & Cache Shield)"]
        PanZoom["🔍 Pan, Zoom & Fullscreen\n(Mouse Drag / Wheel / Touch)"]
        YClient["🧩 Yjs Client Doc & Provider"]
        IDB[("💾 Browser IndexedDB\n(y-indexeddb Offline Cache)")]

        Editor <--> YClient
        YClient <--> IDB
        Editor -.->|Line-to-DOM Scroll Sync| Preview
        Preview --> Renderer --> PanZoom
    end

    subgraph Network ["Real-Time Transport Layer"]
        WS["📡 WebSocket Protocol Relay\n(/ws/doc/:document_id)"]
        Awareness["👥 Ephemeral Presence\n(Cursors, Selections, Avatars)"]
    end

    subgraph Server ["Backend Server Engine (Node.js & Express)"]
        YServer["⚙️ Yjs WebSocket Room Handler"]
        AutoSave["⏱️ Debounced Auto-Save Engine\n(3.5s Idle Trigger)"]
        Milestone["🏷️ Milestone Engine\n(15-Minute Periodic Checkpoint)"]
        DiffEngine["🔍 Visual Line-Level Diff Service\n(Unified & Side-by-Side)"]
        REST["🚪 REST API Endpoints\n(/api/documents, /api/snapshots)"]
    end

    subgraph Storage ["Unified Persistence Layer"]
        PG[("🐘 PostgreSQL Database\n(users, documents, snapshots, updates)")]
        LocalDB[("📁 Embedded Persistent DB\n(.data/db.json Zero-Config Fallback)")]
    end

    YClient <==>|CRDT Binary Deltas| WS <==> YServer
    YClient <==> Awareness <==> YServer
    YServer --> AutoSave --> Storage
    YServer --> Milestone --> Storage
    REST <--> Storage
    DiffEngine <--> Storage
    Storage --- PG
    Storage --- LocalDB

    classDef primary fill:#4f46e5,stroke:#3730a3,stroke-width:2px,color:#ffffff;
    classDef client fill:#0f172a,stroke:#6366f1,stroke-width:2px,color:#ffffff;
    classDef storage fill:#059669,stroke:#047857,stroke-width:2px,color:#ffffff;
    classDef network fill:#0284c7,stroke:#0369a1,stroke-width:2px,color:#ffffff;

    class Editor,Preview,Renderer,PanZoom client;
    class WS,Awareness network;
    class YServer,AutoSave,Milestone,DiffEngine,REST primary;
    class PG,LocalDB storage;
```

---

## ✨ Core Capabilities

### 1. Split-Screen Editor & Zero-Flicker Live Mermaid Renderer
- **Two-Pane Split Screen**: Raw Markdown editor on the left powered by **CodeMirror 6** (syntax highlighting, active line highlight, fold gutter, line numbers) and live rendered preview on the right.
- **Synchronized Vertical Scrolling**: Bi-directional smooth scroll synchronization calculated using line-to-DOM element mapping (`data-line` attributes) rather than naive percentage scrolling.
- **GFM Markdown Engine**: Complete support for GitHub Flavored Markdown, including formatted data tables, interactive task lists (`- [x]`), blockquotes, and code blocks.
- **Graceful Syntax Error Shield**: When mid-typing complex Mermaid diagrams, syntax errors are gracefully caught. The system **retains the last valid rendered SVG** in the preview pane and displays a non-intrusive warning badge instead of crashing or blanking the diagram.
- **Pan, Zoom & Fullscreen Inspection**: Every Mermaid diagram is wrapped in an interactive pan-and-zoom container supporting mouse wheel zooming, click-and-drag panning, 1:1 view reset, and a fullscreen modal inspection canvas for large architecture diagrams.

### 2. Real-Time Multi-User Synchronization (WebSockets + CRDTs)
- **Deterministic Conflict-Free Merging**: Powered by **Yjs CRDTs** (`y-codemirror.next` + `y-websocket`), allowing multiple team members to edit simultaneously with character-level precision and zero text overwrites.
- **Room & Document Scoping**: Isolated WebSocket rooms scoped per document (`/ws/doc/{doc_id}`).
- **Ephemeral Awareness & Presence**: Broadcasts real-time active collaborator states, custom user avatar colors, initials, live cursor line/column indicators, and active text selections.
- **Offline Resilience**: Local edits are continuously buffered in the browser's **IndexedDB** (`y-indexeddb`). When network connection drops, editing continues uninterrupted, and deltas automatically reconcile upon reconnection.

### 3. Version History Snapshots & Visual Diff Viewer
- **Debounced Auto-Save**: Persists working Markdown state and binary CRDT deltas to the database 3.5 seconds after editing pauses.
- **Milestone Version Snapshots**: Automatically captures version snapshots every 15 minutes of active editing, or manually when clicking **"Save Current Version"** with an audit commit message.
- **Visual Diff Viewer**: Interactive modal comparing any historical snapshot against the current document, featuring both **Unified Line Diff** (with `+` and `-` additions/removals) and **Side-by-Side Split Diff**.
- **Non-Destructive One-Click Rollback**: Restoring past versions automatically captures a safety backup snapshot of the current state first, then propagates the restored content across all connected active WebSocket sessions via CRDT transactions.

### 4. Clean Offline Export Pipeline
- **Self-Contained Static HTML Export**: Inlines typography styles, table borders, callouts, and serialized vector SVGs directly into a single offline-ready `.html` file with **zero external CDN dependencies**.
- **Print-Ready Clean PDF Export**: Features a dedicated client-side print stylesheet (`@media print`) that strips editor chrome, toolbars, and buttons, enforcing `break-inside: avoid` on diagrams and tables so elements are never split across pages.
- **Diagram-Only Export**: Hover toolbar on any individual Mermaid diagram allows one-click export as standalone `.svg` or high-DPI `.png` (rasterized at 2.5x resolution via HTML5 canvas).

### 5. Developer Usability & Quickstarter Polish
- **Slash Commands (`/`)**: Type `/flowchart`, `/sequence`, `/er`, `/table`, `/class`, `/state`, or `/git` to immediately insert validated Mermaid boilerplate at the cursor.
- **Starter Architecture Templates**: Built-in template modal with one-click insertion:
  1. *System Architecture RFC* (Ingress, Kafka, Microservices, Redis, PostgreSQL)
  2. *API Sequence Design* (Idempotent payment transactions, 3D-Secure, webhooks)
  3. *Database ER Schema* (Multi-tenant e-commerce entity relationship model)
  4. *Sprint Retrospective* (Milestones timeline, feedback mindmap, action checklist)
- **Instant Public Share Links**: Generates read-only public URLs (`/view/{slug}`) for sharing documentation with stakeholders without requiring login.

---

## 🚀 Quickstart Guide

### Prerequisites
- **Node.js** v18+ (tested on Node v20, v22, and v26)
- **npm** v9+

### 1. Installation

```bash
# Clone the repository
git clone https://github.com/jitesh2907/Collaborative-Markdown-Diagram-Whiteboard-main.git
cd Collaborative-Markdown-Diagram-Whiteboard-main

# Install root, backend server, and frontend client dependencies
npm run install:all
```

### 2. Run in Development Mode

```bash
# Concurrently starts the backend server (port 3001) and Vite dev server (port 5173)
npm run dev
```

Visit **`http://localhost:5173`** in your browser.  
Open the same URL in two different browser tabs to observe live collaborative cursors and character-level CRDT synchronization!

### 3. Run in Production Mode

```bash
# Build server TypeScript and client Vite bundle
npm run build

# Start production server (serves REST API, WebSockets, and frontend SPA on port 3001)
npm start
```

Visit **`http://localhost:3001`**.

### 4. Deploy to Vercel

🌐 **Live Deployment:** [https://collaborative-markdown-diagram-whit.vercel.app/](https://collaborative-markdown-diagram-whit.vercel.app/)

This repository includes a [`vercel.json`](./vercel.json) configured with Vercel Services (`client` via Vite and `server` via Express):

1. Import `https://github.com/jitesh2907/Collaborative-Markdown-Diagram-Whiteboard-main` into Vercel.
2. *(Recommended for persistence)* Set `DATABASE_URL` in **Vercel Project Settings → Environment Variables** (otherwise serverless falls back to ephemeral `/tmp/.data/db.json`).
3. *(Optional for live multi-user WebSockets)* Vercel serverless functions do not host persistent WebSockets (`/ws`); deploy `server/` on a WebSocket-capable host (e.g. Render, Railway, Fly.io) and set `VITE_WS_URL` (such as `wss://your-server.example.com/ws/doc`) in Vercel Environment Variables.

---

## 🗄️ Persistence & Database Setup

MermaidFlow features an **abstract database adapter** that works out of the box with zero external configuration, while also providing full native PostgreSQL support:

| Storage Mode | Setup Required | Description |
| :--- | :--- | :--- |
| **Embedded Persistent DB** *(Default)* | **None (Zero Config)** | Automatically initializes `.data/db.json` with relational document and snapshot storage. Persists between restarts. |
| **PostgreSQL Database** | Set `DATABASE_URL` | Connects via connection pool (`pg`), runs `schema.sql` migrations automatically, and stores binary CRDT logs. |

### Running with PostgreSQL via Docker Compose

```bash
# Start PostgreSQL container and production app
docker compose up --build
```

Or configure your existing PostgreSQL database in `.env`:

```env
PORT=3001
DATABASE_URL=postgres://postgres:password@localhost:5432/mermaidflow_db
```

### Database Schema Overview

```sql
-- Core PostgreSQL Relational Tables
CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    display_name VARCHAR(255) NOT NULL,
    avatar_color VARCHAR(32) NOT NULL DEFAULT '#6366f1',
    session_token VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE documents (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    share_slug VARCHAR(64) UNIQUE NOT NULL,
    permissions VARCHAR(32) DEFAULT 'edit',
    content TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE document_snapshots (
    id VARCHAR(64) PRIMARY KEY,
    document_id VARCHAR(64) NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    author_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(255) DEFAULT 'Anonymous',
    label VARCHAR(32) NOT NULL DEFAULT 'auto', -- 'auto' | 'milestone' | 'manual' | 'restore_backup'
    commit_message VARCHAR(255) DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE document_updates (
    id BIGSERIAL PRIMARY KEY,
    document_id VARCHAR(64) NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    update_data BYTEA NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## ⚡ Slash Commands & Quick Snippets

In the CodeMirror editor, type `/` on any new line to trigger the autocomplete palette:

| Command | Snippet Inserted | Diagram Type |
| :--- | :--- | :--- |
| `/flowchart` | Decision nodes, subgraphs, and styled status classes | Mermaid `flowchart TD` |
| `/sequence` | Multi-party actor sequence with activations and alt branches | Mermaid `sequenceDiagram` |
| `/er` | Entities, primary/foreign keys, and cardinality relations | Mermaid `erDiagram` |
| `/table` | Markdown GFM data table with aligned headers | GFM Markdown Table |
| `/class` | Object-oriented class hierarchy with methods and inheritance | Mermaid `classDiagram` |
| `/state` | Finite state machine transitions and composite states | Mermaid `stateDiagram-v2` |
| `/git` | Branching, commits, tags, and pull request merge graph | Mermaid `gitGraph` |

---

## 📡 REST & WebSocket API Reference

### WebSocket Endpoint

```
ws://localhost:3001/ws/doc/:document_id
```
- Manages Yjs document synchronization and awareness relay.
- Accepts CRDT update deltas and awareness state exchanges.

### REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Healthcheck and service timestamp |
| `GET` | `/api/documents` | List all workspace documents |
| `POST` | `/api/documents` | Create document (optional template ID & initial content) |
| `GET` | `/api/documents/:id` | Fetch document by unique ID |
| `GET` | `/api/documents/slug/:slug` | Fetch document by public share slug |
| `PUT` | `/api/documents/:id` | Update document title, content, or permissions |
| `DELETE` | `/api/documents/:id` | Delete document and cascade delete snapshots |
| `GET` | `/api/documents/:id/snapshots` | Retrieve version timeline snapshots for document |
| `POST` | `/api/documents/:id/snapshots` | Create manual milestone snapshot with commit message |
| `GET` | `/api/documents/:id/snapshots/:snapId/diff` | Compute line-level visual diff between snapshot and current doc |
| `POST` | `/api/documents/:id/snapshots/:snapId/restore` | Non-destructively restore snapshot with safety backup |
| `GET` | `/api/templates` | List pre-configured architectural starter templates |

---

## 📂 Repository Layout

```
.
├── client/                           # React + TypeScript Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Editor/               # CodeMirror 6, slash commands & theme
│   │   │   ├── Preview/              # Live markdown & synchronized scrolling
│   │   │   ├── Mermaid/              # Pan/zoom container, cache shield & export
│   │   │   ├── DiffViewer/           # Visual unified & side-by-side diff modal
│   │   │   ├── HistorySidebar/       # Version timeline & snapshot rollback
│   │   │   ├── TemplatePicker/       # Architectural template modal
│   │   │   ├── Navbar/               # Document title, presence avatars & layout
│   │   │   ├── ShareModal/           # Instant public read-only & edit links
│   │   │   ├── DocumentList/         # Workspace document drawer
│   │   │   └── ViewOnly/             # Clean public read-only view (/view/:slug)
│   │   ├── hooks/
│   │   │   └── useCollaboration.ts   # Yjs + WebSocket + IndexedDB hook
│   │   ├── lib/
│   │   │   ├── exportUtils.ts        # Self-contained HTML & print PDF generator
│   │   │   ├── markdown.ts           # GFM segmenter & data-line injector
│   │   │   └── mermaidRenderer.ts    # Async renderer with error-retaining cache
│   │   ├── types.ts                  # Shared TypeScript interfaces
│   │   ├── App.tsx                   # Main split-pane workspace layout
│   │   ├── index.css                 # Typography & @media print styles
│   │   └── main.tsx                  # React DOM bootstrap
│   ├── index.html                    # HTML document entrypoint
│   ├── tailwind.config.js            # Tailwind CSS configuration
│   └── vite.config.ts                # Vite build & development proxy setup
├── server/                           # Node.js + Express Backend
│   ├── src/
│   │   ├── db/
│   │   │   ├── index.ts              # Unified PostgreSQL & local storage service
│   │   │   ├── schema.sql            # PostgreSQL relational schema
│   │   │   └── templates.ts          # Seed templates (RFC, Sequence, ER, Retro)
│   │   ├── routes/
│   │   │   ├── documents.ts          # Documents REST endpoints
│   │   │   ├── snapshots.ts          # Snapshots, diff & restore endpoints
│   │   │   └── templates.ts          # Template catalog endpoint
│   │   ├── websocket/
│   │   │   └── yjsHandler.ts         # Yjs persistence, auto-save & milestones
│   │   └── index.ts                  # HTTP & WebSocket server entrypoint
│   ├── package.json
│   └── tsconfig.json
├── test/
│   └── e2e-check.mjs                 # 10-point automated end-to-end verification
├── .env.example                      # Environment variables template
├── docker-compose.yml                # Docker compose for Node.js + PostgreSQL
├── Dockerfile                        # Multi-stage production container build
├── package.json                      # Workspace root scripts (dev, build, start)
└── README.md                         # Product documentation
```

---

## 👥 Contributors

- **[jitesh2907](https://github.com/jitesh2907)** — Creator & Maintainer

---

## 📄 License

Copyright (c) 2026 [jitesh2907](https://github.com/jitesh2907/Collaborative-Markdown-Diagram-Whiteboard-main).  
Distributed under the **MIT License**. See [LICENSE](./LICENSE) for details.

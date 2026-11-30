export interface Template {
  id: string;
  title: string;
  description: string;
  category: string;
  content: string;
}

export const STARTER_TEMPLATES: Template[] = [
  {
    id: 'system-architecture-rfc',
    title: 'System Architecture RFC',
    description: 'Cloud microservices architecture with API Gateway, Cache, Message Queue, and Worker nodes.',
    category: 'Architecture',
    content: `# RFC-042: Next-Gen Real-Time Event Processing Architecture

> **Status:** APPROVED  
> **Author:** Platform Engineering Team  
> **Target Release:** Q3 2026  

---

## 1. Executive Summary

This architecture proposal redesigns our core event ingestion and stream processing pipelines to handle 100k+ events/sec with sub-50ms latency. The system guarantees strictly-ordered delivery, idempotency, and automated horizontal scaling.

## 2. High-Level Architecture

\`\`\`mermaid
flowchart TD
    Client["🌐 Client Applications\n(Web / Mobile / IoT)"]
    CDN["🛡️ Cloudflare Edge / WAF"]
    LB["⚖️ Global Load Balancer"]
    
    subgraph Ingress ["Edge & Ingress Layer"]
        Gateway["🚪 API Gateway (Kong / Envoy)"]
        AuthSvc["🔐 Auth0 / JWT Verifier"]
    end

    subgraph Messaging ["Message Streaming Backbone"]
        Kafka["📨 Apache Kafka / Redpanda Cluster\n(Partitioned by tenant_id)"]
        DeadLetter["⚠️ Dead Letter Queue (DLQ)"]
    end

    subgraph Services ["Core Microservices"]
        IngestSvc["⚡ Ingestion Service (Go)"]
        WorkerPool["⚙️ Event Processor Workers (Node.js/Rust)"]
        NotificationSvc["🔔 Push Notification Service"]
    end

    subgraph Storage ["Persistence & Cache"]
        Redis[("⚡ Redis Cluster\n(Session & Rate Limiting)")]
        Postgres[("🐘 PostgreSQL\n(Master-Replica with pgvector)")]
        S3[("📦 Object Storage\n(Historical Event Archive)")]
    end

    Client --> CDN --> LB --> Gateway
    Gateway <--> AuthSvc
    Gateway --> IngestSvc
    IngestSvc <--> Redis
    IngestSvc --> Kafka
    Kafka --> WorkerPool
    Kafka -.->|Failed Events| DeadLetter
    WorkerPool --> Postgres
    WorkerPool --> S3
    WorkerPool --> NotificationSvc
    NotificationSvc --> Client

    classDef primary fill:#4f46e5,stroke:#3730a3,stroke-width:2px,color:#ffffff;
    classDef storage fill:#059669,stroke:#047857,stroke-width:2px,color:#ffffff;
    classDef warning fill:#dc2626,stroke:#991b1b,stroke-width:2px,color:#ffffff;
    class Gateway,IngestSvc,WorkerPool primary;
    class Redis,Postgres,S3 storage;
    class DeadLetter warning;
\`\`\`

## 3. SLA & Performance Targets

| Metric | Target | P99 Target | Monitoring Tool |
| :--- | :--- | :--- | :--- |
| **Ingress Latency** | < 25ms | < 45ms | Datadog APM |
| **Throughput** | 100k req/s | 180k req/s | Prometheus |
| **Data Durability** | 99.9999% | 99.99999% | Kafka Min ISR = 2 |
| **Recovery Time (RTO)** | < 1 min | < 3 mins | AWS Multi-AZ |

## 4. Key Implementation Decisions

- [x] Adopt **Yjs CRDTs** for zero-conflict collaboration across team members.
- [x] Use **PostgreSQL with JSONB** for version snapshot storage.
- [ ] Migrate consumer group balance to cooperative sticky assignment.
- [ ] Implement end-to-end payload encryption via envelope keys.
`
  },
  {
    id: 'api-sequence-design',
    title: 'API Sequence Design',
    description: 'Distributed payment transaction flow with Stripe, 3D-Secure, idempotency check, and webhooks.',
    category: 'API & Integration',
    content: `# Payment Processing & 3D-Secure Transaction Flow

> **Protocol:** HTTPS REST + Webhook Event Bus  
> **Security:** mTLS + SHA-256 HMAC Signature Verification  

---

## 1. Sequence Overview

The diagram below outlines the end-to-end checkout execution flow, including idempotency lock verification, payment intent confirmation, payment gateway interaction, and asynchronous webhook reconciliation.

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as 👤 Buyer
    participant Client as 💻 Checkout Frontend
    participant Server as 🏢 Payment API
    participant DB as 🗄️ PostgreSQL (Idempotency Store)
    participant Stripe as 💳 Stripe Gateway
    participant Webhook as ⚡ Webhook Handler

    User->>Client: Click "Place Order ($149)"
    Client->>Server: POST /v1/payments (Idempotency-Key: idemp_982a)
    
    activate Server
    Server->>DB: Check & Lock Idempotency Key
    alt Key already executed
        DB-->>Server: Return cached completed transaction
        Server-->>Client: 200 OK (Previous Result)
    else Key is fresh
        DB-->>Server: Lock acquired (status: PENDING)
        Server->>Stripe: Create PaymentIntent (amount: 14900, currency: USD)
        Stripe-->>Server: 201 Created (client_secret, status: requires_action)
        Server-->>Client: 200 OK (Requires 3DS Challenge)
    end
    deactivate Server

    Client->>User: Display 3DS Bank Modal
    User->>Client: Submit SMS OTP code
    Client->>Stripe: Confirm Card with 3DS OTP
    Stripe-->>Client: Payment Authenticated (status: succeeded)

    par Asynchronous Webhook Delivery
        Stripe->>Webhook: POST /webhooks/stripe (event: payment_intent.succeeded)
        activate Webhook
        Webhook->>Webhook: Verify HMAC-SHA256 Signature
        Webhook->>DB: Update Order Status -> 'PAID'
        Webhook->>DB: Release Idempotency Lock
        Webhook-->>Stripe: 200 OK (Acknowledged)
        deactivate Webhook
    and Client Polling / UI Confirmation
        Client->>Server: GET /v1/orders/{order_id}
        Server->>DB: Query Order Status
        DB-->>Server: status: PAID
        Server-->>Client: 200 OK (Order Confirmed)
        Client->>User: Display Success Screen & Invoice
    end
\`\`\`

## 2. Failure Recovery Scenarios

\`\`\`mermaid
flowchart LR
    A[Payment Failure] --> B{Retry Allowed?}
    B -->|Yes| C[Backoff Algorithm: 2^n * 500ms]
    B -->|No - Insufficient Funds| D[Notify Customer to Update Card]
    C --> E[Re-attempt Charge]
    E -->|Success| F[Order Completed]
    E -->|Fail x3| G[Cancel Order & Alert Fraud Svc]
\`\`\`
`
  },
  {
    id: 'database-er-schema',
    title: 'Database ER Schema',
    description: 'High-volume e-commerce entity relationship diagram with users, orders, line items, and audit trail.',
    category: 'Database Design',
    content: `# E-Commerce Multi-Tenant Entity Relationship Model

> **Database:** PostgreSQL 16 (Logical Replication & Partitioning)  
> **Schema Revision:** 3.4.0  

---

## 1. Domain Entities & Relationships

\`\`\`mermaid
erDiagram
    ORGANIZATION ||--o{ USER : contains
    ORGANIZATION ||--o{ PRODUCT : owns
    USER ||--o{ ORDER : places
    USER ||--o{ SESSION_AUDIT : logs
    PRODUCT ||--o{ INVENTORY_ITEM : tracks
    ORDER ||--|{ ORDER_ITEM : includes
    PRODUCT ||--o{ ORDER_ITEM : referenced_by
    ORDER ||--|| INVOICE : generates
    ORDER ||--o{ PAYMENT_TRANSACTION : settles

    ORGANIZATION {
        uuid id PK
        string name
        string plan_tier
        timestamp created_at
    }

    USER {
        uuid id PK
        uuid organization_id FK
        string email UK
        string password_hash
        string full_name
        string role
        boolean is_active
        timestamp created_at
    }

    PRODUCT {
        uuid id PK
        uuid organization_id FK
        string sku UK
        string name
        numeric price
        string currency
        boolean is_published
    }

    ORDER {
        uuid id PK
        uuid user_id FK
        string order_number UK
        string status
        numeric total_amount
        numeric tax_amount
        timestamp placed_at
    }

    ORDER_ITEM {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        integer quantity
        numeric unit_price
        numeric subtotal
    }

    PAYMENT_TRANSACTION {
        uuid id PK
        uuid order_id FK
        string gateway_ref UK
        numeric amount
        string status
        string payment_method
        timestamp created_at
    }

    INVOICE {
        uuid id PK
        uuid order_id FK
        string invoice_pdf_url
        timestamp due_date
        timestamp paid_at
    }
\`\`\`

## 2. Partitioning Strategy

- **ORDER** and **ORDER_ITEM** are horizontally partitioned by month using \`RANGE (placed_at)\`.
- Indexes:
  - \`CREATE INDEX idx_orders_user_placed ON orders(user_id, placed_at DESC);\`
  - \`CREATE INDEX idx_products_org_sku ON products(organization_id, sku);\`
`
  },
  {
    id: 'sprint-retrospective',
    title: 'Sprint Retrospective',
    description: 'Agile team retrospective board with timeline, what went well, learnings, and action plan.',
    category: 'Agile & Team',
    content: `# Sprint 42 Retrospective: Real-Time Engine Launch

> **Sprint Duration:** Nov 17 – Nov 30  
> **Velocity:** 48 Story Points Completed (Planned: 45)  
> **Facilitator:** Lead Scrum Master  

---

## 1. Sprint Milestones Timeline

\`\`\`mermaid
timeline
    title Sprint 42 Execution Milestones
    section Week 1
        Sprint Kickoff & Planning : Architecture Alignment
        CRDT WebSocket Engine : Yjs Prototypes validated
        Split-Pane UI : Monaco & CodeMirror benchmarks
    section Week 2
        Mermaid Error Shield : Syntax error retention implemented
        Version Diff Viewer : Visual snapshot rollback ready
        Release Candidate : Load test at 2,000 concurrent sockets
        Production Launch : 0 Downtime Deployment 🎉
\`\`\`

## 2. Retro Feedback Radar

\`\`\`mermaid
mindmap
  root((Sprint 42 Retro))
    🚀 What Went Great
      Yjs integration merged flawlessly
      Zero-flicker Mermaid preview
      Clean PDF export formatting
    💡 Key Learnings
      PostgreSQL connection pooling is vital
      PanZoom transforms need touch support
      Debounced auto-save prevents DB saturation
    🎯 Action Items for Sprint 43
      Add dark/light theme toggle
      Expose REST API token authentication
      Benchmarking memory usage under 100 tabs
\`\`\`

## 3. Action Items Checklist

- [x] Deploy WebSocket cluster with auto-reconnection resilience
- [x] Implement non-intrusive Mermaid error badge
- [ ] Add Redis adapter for horizontal scaling across multiple servers
- [ ] Schedule team celebration pizza party 🍕
`
  }
];

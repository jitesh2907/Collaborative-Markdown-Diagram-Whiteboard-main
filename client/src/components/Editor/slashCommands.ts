import { Completion, CompletionContext } from '@codemirror/autocomplete';

export const SLASH_COMMANDS: Completion[] = [
  {
    label: '/flowchart',
    type: 'snippet',
    detail: 'Mermaid Flowchart with decisions & styling',
    apply: `\`\`\`mermaid
flowchart TD
    A[Start Client] --> B{Valid Auth Token?}
    B -->|Yes| C[Process Request via API]
    B -->|No| D[401 Unauthorized Response]
    C --> E[(PostgreSQL Database)]
    E --> F[200 Success Response]
\`\`\`
`,
  },
  {
    label: '/sequence',
    type: 'snippet',
    detail: 'Mermaid Sequence Diagram with participants',
    apply: `\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as 👤 User
    participant App as 📱 Mobile Client
    participant API as ⚡ API Gateway
    participant DB as 🐘 PostgreSQL

    User->>App: Tap "Submit Action"
    App->>API: POST /api/v1/action
    activate API
    API->>DB: INSERT INTO audit_log
    DB-->>API: ACK (id: 42)
    API-->>App: 200 OK (Success)
    deactivate API
    App-->>User: Show Success Toast
\`\`\`
`,
  },
  {
    label: '/er',
    type: 'snippet',
    detail: 'Mermaid Entity Relationship Diagram (ERD)',
    apply: `\`\`\`mermaid
erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    CUSTOMER {
        uuid id PK
        string email UK
        string name
        timestamp created_at
    }
    ORDER {
        uuid id PK
        uuid customer_id FK
        string status
        numeric total_amount
    }
    ORDER_ITEM {
        uuid id PK
        uuid order_id FK
        string sku
        integer quantity
    }
\`\`\`
`,
  },
  {
    label: '/table',
    type: 'snippet',
    detail: 'Markdown GFM Data Table',
    apply: `| Field Name | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| \`id\` | UUID | Yes | Primary unique identifier |
| \`name\` | String | Yes | Human-readable title |
| \`status\` | Enum | No | Current lifecycle state |
| \`created_at\` | Timestamp | Yes | Auto-generated record creation timestamp |
`,
  },
  {
    label: '/class',
    type: 'snippet',
    detail: 'Mermaid Class Diagram (OOP structure)',
    apply: `\`\`\`mermaid
classDiagram
    class ServiceEngine {
        +String serviceId
        +Boolean isRunning
        +start() void
        +stop() void
        #processEvents(List events)
    }
    class EventWorker {
        +int maxConcurrency
        +poll() void
    }
    ServiceEngine <|-- EventWorker : inherits
\`\`\`
`,
  },
  {
    label: '/state',
    type: 'snippet',
    detail: 'Mermaid State Diagram (FSM lifecycle)',
    apply: `\`\`\`mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Processing : Event Received
    Processing --> Verified : Schema Validated
    Processing --> Failed : Validation Error
    Verified --> Completed : DB Written
    Failed --> Idle : Error Dispatched
    Completed --> [*]
\`\`\`
`,
  },
  {
    label: '/git',
    type: 'snippet',
    detail: 'Mermaid Git Graph (branching workflow)',
    apply: `\`\`\`mermaid
gitGraph
    commit id: "Initial commit"
    branch feature/crdt-sync
    checkout feature/crdt-sync
    commit id: "Add Yjs provider"
    commit id: "Add awareness cursors"
    checkout main
    merge feature/crdt-sync id: "Merge PR #14"
    commit id: "Tag v1.0.0" tag: "v1.0.0"
\`\`\`
`,
  },
];

export function slashCommandCompletion(context: CompletionContext) {
  const word = context.matchBefore(/\/[\w-]*/);
  if (!word) return null;
  if (word.from === word.to && !context.explicit) return null;

  return {
    from: word.from,
    options: SLASH_COMMANDS,
  };
}

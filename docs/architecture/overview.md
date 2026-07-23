# System Architecture Overview

MetaPilot is designed as a **Modular Monolith Monorepo** providing unified codebase management, high developer velocity, and clear subsystem isolation.

---

## High-Level Architecture Diagram

```mermaid
graph TB
    subgraph Client Layer
        UI["Next.js 16 Web App<br/>(React 19 / Turbopack)"]
    end

    subgraph API & Gateway Layer
        Daphne["Daphne 4.0 ASGI Server<br/>(:8000)"]
        MW["Django Middleware Stack<br/>(Tenant Resolution / CORS / Security)"]
        DRF["Django REST Framework API"]
        Channels["Django Channels 4.0<br/>(WebSockets)"]
    end

    subgraph Business Logic Modules
        Users["Users Module"]
        Tenants["Tenants Module"]
        Campaigns["Campaigns Module"]
        Messaging["Messaging & Templates"]
        Inbox["Inbox Module"]
        Scheduler["Scheduler Module"]
        AI["AI Chatbot Module"]
    end

    subgraph Data & Queue Layer
        DB[(SQLite / PostgreSQL)]
        Redis[(Redis 7.0<br/>Broker & Channel Layer)]
    end

    subgraph Worker & Background Layer
        CeleryWorker["Celery 5.3 Workers<br/>(4 Concurrency)"]
        CeleryBeat["Celery Beat Scheduler"]
    end

    subgraph External Integrations
        MetaAPI["Meta Graph API v22.0"]
        OpenRouter["OpenRouter LLM API"]
    end

    UI -->|HTTP REST / JWT| Daphne
    UI -->|WebSockets| Daphne
    Daphne --> MW
    MW --> DRF
    MW --> Channels
    DRF --> Users & Tenants & Campaigns & Messaging & Scheduler & AI
    Channels --> Inbox
    DRF --> DB
    Channels <--> Redis
    CeleryWorker <--> Redis
    CeleryBeat --> Redis
    CeleryWorker --> DB
    CeleryWorker --> MetaAPI
    AI --> OpenRouter
    MetaAPI -->|Webhooks| DRF
```

---

## Monorepo Structure Layout

```text
metapilot/
├── apps/                         # Frontend Application (Next.js 16)
│   ├── src/
│   │   ├── app/                  # Next.js App Router pages (/dashboard, /auth, etc.)
│   │   ├── components/           # UI Components (landing, dashboard, modals)
│   │   ├── services/             # Frontend API integration services
│   │   ├── hooks/                # Custom React hooks (useAuth, useInbox, useWebSocket)
│   │   └── lib/                  # Utilities & API client
├── services/
│   └── api/                      # Backend Service (Django 6.0 Modular Monolith)
│       ├── core/                 # Settings, ASGI, WSGI, URLs configuration
│       ├── users/                # Custom User model & authentication
│       ├── tenants/              # Multi-tenancy, Agencies, Encryption, Audit Logs
│       ├── api/                  # Unified ViewSets & REST endpoints
│       ├── messaging/            # Conversations & WhatsApp message models
│       ├── campaigns/            # Broadcast campaigns & recipient targeting
│       ├── templates/            # WhatsApp HSM message templates
│       ├── inbox/                # Realtime chat inbox & WebSockets
│       ├── scheduler/            # Celery broadcast scheduler & token bucket
│       ├── chatbot/              # Platform AI assistant & RAG context
│       ├── wa_chatbot/           # WhatsApp AI auto-responder & vision handler
│       ├── notifications/        # System alerts & unread counters
│       └── webhooks/             # Meta Graph API webhook ingestion
├── scripts/                      # Developer automation & operational CLI scripts
├── infrastructure/               # Docker & Compose deployment configurations
└── docs/                         # Documentation suite
```

---

## Subsystem Component Breakdown

1. **Next.js 16 Web Application**: Rendered with Turbopack, providing dashboard pages for Client management, User management, Broadcast creation, Template builder, Realtime Chat Inbox, and Audit logs.
2. **Daphne ASGI Server**: High-throughput async server handling both HTTP REST requests and long-lived WebSocket connections on port 8000.
3. **Django 6 REST API**: Modular Django applications providing RESTful endpoints, JWT validation, and RBAC permissions.
4. **Django Channels & Redis**: Handles live WebSocket connections under `/ws/inbox/<tenant_id>/`, broadcasting messages across agents instantly.
5. **Celery Worker & Beat Engine**: Asynchronous job runner executing scheduled broadcasts, webhook retries, and AI context processing.

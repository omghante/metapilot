# System Architecture Diagrams

This document visualizes the macro-architecture and component boundaries of MetaPilot.

---

## High-Level Infrastructure Diagram

```mermaid
graph TB
    subgraph Client Tier
        UI["Next.js 16 Web Application<br/>(Port 3000)"]
    end

    subgraph Application Server Tier
        Daphne["Daphne ASGI Server<br/>(Port 8000)"]
        DRF["Django REST Framework"]
        Channels["Django Channels (WebSockets)"]
    end

    subgraph Data & Queue Tier
        Redis["Redis 7.0<br/>(Broker DB 0 / Channels DB 1)"]
        DB[(PostgreSQL / SQLite)]
    end

    subgraph Asynchronous Worker Tier
        Worker["Celery Worker Nodes"]
        Beat["Celery Beat Scheduler"]
    end

    subgraph External Cloud Services
        Meta["Meta WhatsApp Graph API v22.0"]
        OpenRouter["OpenRouter LLM & Vision API"]
    end

    UI -->|HTTPS / JWT| Daphne
    UI -->|WSS / WebSockets| Daphne
    Daphne --> DRF
    Daphne --> Channels
    DRF --> DB
    Channels <--> Redis
    Worker <--> Redis
    Beat --> Redis
    Worker --> DB
    Worker --> Meta
    Worker --> OpenRouter
    Meta -->|Webhooks| DRF
```

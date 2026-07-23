# Component Interaction Map

This document outlines how major services, background workers, storage layers, and external APIs interact during end-to-end operations in MetaPilot.

---

## Complete System Data Flow Map

```mermaid
flowchart TD
    subgraph Client Application
        Dashboard["Next.js 16 Dashboard"]
        InboxUI["Realtime Chat Inbox UI"]
    end

    subgraph Core API Infrastructure
        Daphne["Daphne ASGI Server"]
        DRF["Django REST API"]
        Channels["Django Channels WS"]
    end

    subgraph Datastores
        DB[(PostgreSQL / SQLite Database)]
        RedisDB[(Redis Datastore)]
    end

    subgraph Background Processing
        Beat["Celery Beat Scheduler"]
        Worker["Celery Worker Nodes"]
    end

    subgraph External Platforms
        MetaCloud["Meta WhatsApp Cloud API v22.0"]
        OpenRouterAI["OpenRouter LLM API"]
    end

    %% Flow 1: Campaign Creation & Scheduling
    Dashboard -->|1. Create Campaign| DRF
    DRF -->|2. Save Campaign & Recipients| DB
    Beat -->|3. Poll Scheduled Jobs| DB
    Beat -->|4. Push Job to Redis Queue| RedisDB
    RedisDB -->|5. Pop Job Task| Worker
    Worker -->|6. Encrypt Token / Fetch Secrets| DB
    Worker -->|7. Send HSM Messages| MetaCloud
    MetaCloud -->|8. Return Message ID| Worker
    Worker -->|9. Update Broadcast Status| DB

    %% Flow 2: Webhook Processing & Realtime Inbox
    MetaCloud -->|10. Inbound Webhook Event| DRF
    DRF -->|11. Verify Signature & Save Message| DB
    DRF -->|12. Trigger Optional AI Responders| Worker
    Worker -->|13. Prompt Context & Vision| OpenRouterAI
    OpenRouterAI -->|14. Generated Response| Worker
    Worker -->|15. Outbound Auto-Reply| MetaCloud
    DRF -->|16. Publish Event to Redis Group| RedisDB
    RedisDB -->|17. WS Broadcast| Channels
    Channels -->|18. Realtime Message Frame| InboxUI
```

---

## Service Communication Matrix

| Source Service | Target Service | Protocol | Payload Type | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js Dashboard** | **Daphne REST API** | HTTP/2 (HTTPS) | JSON | Management operations, authentication, template builder |
| **Next.js Inbox UI** | **Django Channels** | WebSockets (WSS) | JSON Frames | Live agent chat, unread count badge updates |
| **Django REST API** | **PostgreSQL / SQLite** | TCP / Native | SQL Queries | Relational persistence, audit logs, tenant settings |
| **Django REST API** | **Redis** | TCP (RESP) | Redis Protocol | Session caching, rate limiting, channel publishing |
| **Celery Beat** | **Redis Queue** | TCP (RESP) | Serialized Tasks | Cron task dispatching, heartbeat checks |
| **Celery Workers** | **Meta Cloud API** | HTTPS / REST | JSON (v22.0) | Outbound WhatsApp template and text messaging |
| **Celery Workers** | **OpenRouter API** | HTTPS / REST | JSON | AI Chatbot text completions and vision analysis |
| **Meta Cloud API** | **Django Webhook View** | HTTPS POST | JSON Webhook | Inbound message delivery and status updates (`sent`, `delivered`, `read`) |

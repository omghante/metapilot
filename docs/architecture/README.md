# Architecture Directory

Welcome to the **Architecture** section of the MetaPilot documentation. This section covers system design, request execution lifecycles, cross-component interactions, security threat modeling, multi-tenancy, and core subsystem specifications.

## Contents

- **[System Overview](architecture/overview.md)**: Monorepo layout, Next.js + Django ASGI stack, component breakdown.
- **[Architecture Evolution](architecture/evolution.md)**: Historical record of system choices from single-process to AI multi-tenant SaaS.
- **[Request Lifecycle](architecture/request-lifecycle.md)**: Step-by-step traversal of HTTP REST and WebSocket requests.
- **[Component Interactions Map](architecture/component-interactions.md)**: End-to-end data flow between Next.js, Django, Redis, Celery, DB, and Meta API.
- **[Security Threat Model](architecture/threat-model.md)**: Trust boundaries, attack vectors, and security controls.
- **[Multi-Tenancy & Cryptography](architecture/multi-tenancy.md)**: Account hierarchy, tenant resolution, and Fernet AES-256 secret encryption.
- **[Realtime Chat Inbox](architecture/realtime-inbox.md)**: Django Channels, WebSockets, Redis Channel Layer architecture.
- **[Broadcast Scheduler Engine](architecture/scheduler-engine.md)**: Celery Beat scheduler, batching, and Token Bucket rate limiting.
- **[AI Chatbot & Vision Pipeline](architecture/ai-chatbot.md)**: OpenRouter LLM context retrieval and vision model pipeline.
- **[Webhook Processing System](architecture/webhook-system.md)**: Meta Graph API v22.0 webhook ingestion & status lifecycle.

---

## Recommended Reading Order

1. Start with [System Overview](architecture/overview.md) and [Component Interactions Map](architecture/component-interactions.md).
2. Read [Request Lifecycle](architecture/request-lifecycle.md) to understand end-to-end request handling.
3. Explore specific subsystem specifications ([Multi-Tenancy](architecture/multi-tenancy.md), [Scheduler](architecture/scheduler-engine.md), [Realtime Inbox](architecture/realtime-inbox.md)).

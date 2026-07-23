# MetaPilot Documentation Portal

Welcome to the official technical documentation portal for **MetaPilot** — an enterprise-grade, Multi-Tenant SaaS Platform for WhatsApp Marketing, AI Auto-Responders, Broadcast Automation, and Realtime Messaging.

> [!NOTE]
> This portal serves as the central directory for developers, system administrators, solutions architects, and operators.

---

## Documentation Directory Index

| Section | Description | Quick Link |
| :--- | :--- | :--- |
|  **Getting Started** | Overview, installation, local quickstart & env configuration | [Getting Started](getting-started/README.md) |
|  **Engineering Handbook** | Design principles, coding philosophy, error handling & observability | [Engineering Handbook](engineering/README.md) |
|  **Architecture** | System layout, request lifecycle, component interactions & threat model | [Architecture](architecture/README.md) |
|  **Developer Guide** | Dev environment, workflow, testing methodology & style rules | [Developer Guide](developer/README.md) |
|  **API Reference** | REST API endpoints, JWT authentication & WebSocket protocol | [API Reference](api/README.md) |
|  **Backend Modules** | Comprehensive 15-point specifications for all 9 core backend apps | [Backend Modules](modules/README.md) |
|  **Operations & Runbooks** | Production deployment, performance tuning, monitoring & runbooks | [Operations & Runbooks](operations/README.md) |
|  **Architecture Decisions** | ADR index, technical decision logs & architectural evolution | [ADRs & Decision Log](adr/README.md) |
|  **Diagrams** | Mermaid sequence, state, system architecture & ER diagrams | [Diagrams](diagrams/README.md) |
|  **Guides & How-Tos** | User guides for broadcast creation, tenant management & Meta API setup | [Guides](guides/README.md) |
|  **Tutorials** | Step-by-step walkthroughs for campaigns and AI chatbot setup | [Tutorials](tutorials/README.md) |
|  **Examples** | Code snippets (cURL, Python, JS) and `.env` reference configs | [Examples](examples/README.md) |
|  **FAQ & Troubleshooting** | Frequently asked questions and common error resolution guides | [FAQ & Troubleshooting](faq/README.md) |
|  **Changelog** | Release history, version notes & feature evolution | [Changelog](changelog/README.md) |
|  **Glossary** | Technical terms, domain definitions & abbreviations | [Glossary](glossary/README.md) |

---

## System At A Glance

```mermaid
graph TD
    Client["Client Web App (Next.js 16)"] -->|REST / JWT| API["Django 6 ASGI (Daphne)"]
    Client -->|WebSocket| Channels["Django Channels (WebSockets)"]
    API --> DB[(SQLite / PostgreSQL)]
    Channels <--> Redis[(Redis Channel Layer)]
    API --> Redis
    Redis <--> Celery["Celery Workers & Beat Scheduler"]
    Celery -->|Meta Graph API v22.0| WhatsApp["Meta WhatsApp Platform"]
    WhatsApp -->|Webhooks| API
```

---

## Governance & Security

- [Security Policy](file:///run/media/omghante/storage1/Github@omghante/metapilot/SECURITY.md) — Responsible disclosure and vulnerability management.
- [Contribution Guidelines](file:///run/media/omghante/storage1/Github@omghante/metapilot/CONTRIBUTING.md) — Git workflow, branch naming, and pull request standards.
- [Documentation Style Guide](developer/documentation-style.md) — Conventions for adding or updating documentation.

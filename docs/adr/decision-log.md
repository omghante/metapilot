# Chronological Milestone & Decision Log

Summary of key engineering decisions and milestones achieved across the lifecycle of MetaPilot.

---

| Date | Milestone / Decision | Status | Summary |
| :--- | :--- | :---: | :--- |
| **2026-07-01** | Modular Monolith Architecture | Accepted | Structured codebase into decoupled Django apps (`ADR-001`). |
| **2026-07-05** | Celery & Redis Broadcast Scheduler | Accepted | Adopted Celery & Redis for asynchronous broadcast dispatches (`ADR-002`). |
| **2026-07-10** | Fernet AES-256 Secret Encryption | Accepted | Adopted Fernet symmetric encryption for storing tenant Meta access tokens (`ADR-003`). |
| **2026-07-15** | Django Channels Realtime Inbox | Accepted | Migrated HTTP polling to WebSockets via Daphne ASGI and Redis Channel Layer (`ADR-004`). |
| **2026-07-20** | Unified Monorepo Layout | Accepted | Consolidated frontend Next.js app and backend API into single monorepo (`ADR-005`). |

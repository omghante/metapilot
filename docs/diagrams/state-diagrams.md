# State Lifecycle Diagrams Index

This document details state transitions across primary MetaPilot domain entities.

---

## 1. Broadcast Campaign Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Draft: User creates campaign draft
    Draft --> Scheduled: User schedules execution time
    Draft --> Running: Immediate broadcast triggered
    Scheduled --> Running: Celery Beat claims job at scheduled_at
    Running --> Paused: Operator pauses broadcast
    Paused --> Running: Operator resumes broadcast
    Running --> Completed: All recipient messages dispatched
    Running --> Failed: Unrecoverable system or API error
    Completed --> Archived: Campaign archived
    Failed --> Scheduled: Retried after error resolution
```

---

## 2. WhatsApp Message Status State Diagram

```mermaid
stateDiagram-v2
    [*] --> Queued: Message created in local database
    Queued --> Sent: Transmitted to Meta Graph API
    Sent --> Delivered: Recipient device receives message (Webhook)
    Delivered --> Read: Recipient opens message in WhatsApp (Webhook)
    Queued --> Failed: Rate limit / API Token failure
    Sent --> Failed: Undeliverable number / Recipient blocked
```

---

## 3. Tenant Account Status State Diagram

```mermaid
stateDiagram-v2
    [*] --> PendingSetup: Tenant record created
    PendingSetup --> Active: WBA credentials & Fernet key configured
    Active --> Suspended: Non-payment or policy violation
    Suspended --> Active: Account reactivated
    Active --> Terminated: Account deleted by Super Admin
    Terminated --> [*]
```

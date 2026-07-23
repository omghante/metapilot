# Subsystem Sequence Diagrams Index

This document aggregates sequence diagrams for key platform interaction workflows.

---

## 1. JWT Authentication Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / Admin
    participant Client as Next.js Web App
    participant API as Django REST API
    participant DB as Database

    User->>Client: Enter Email & Password
    Client->>API: POST /api/auth/login/
    API->>DB: Query User by Email
    DB-->>API: User Record
    API->>API: Verify Password Hash (PBKDF2)
    alt Valid Credentials
        API->>API: Generate Access (15m) & Refresh Tokens (7d)
        API-->>Client: HTTP 200 OK {access, refresh, user}
        Client->>Client: Save Access Token in Memory & Refresh in Cookie
    else Invalid Credentials
        API-->>Client: HTTP 401 Unauthorized {error: "Invalid credentials"}
    end
```

---

## 2. Broadcast Campaign Scheduling & Delivery Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Tenant Admin
    participant API as Django REST API
    participant DB as Database
    participant Beat as Celery Beat
    participant Queue as Redis Task Queue
    participant Worker as Celery Worker
    participant Meta as Meta Graph API

    Admin->>API: POST /api/campaigns/ {name, template_id, scheduled_at}
    API->>DB: Save Campaign (Status: SCHEDULED)
    DB-->>API: Created Campaign ID
    API-->>Admin: HTTP 201 Created

    loop Every 1 Minute
        Beat->>DB: Query Due Campaigns (scheduled_at <= NOW)
        DB-->>Beat: List of Pending Campaigns
        Beat->>Queue: Push `process_scheduler_job` Task
    end

    Queue->>Worker: Consume Broadcast Task
    Worker->>DB: Fetch Recipients & Fernet Encrypted Meta Access Token
    Worker->>Worker: Decrypt Token using settings.FERNET_KEY
    
    loop For Each Recipient (Token Bucket Rate Limited)
        Worker->>Meta: POST /v22.0/{phone_number_id}/messages
        Meta-->>Worker: HTTP 200 OK {message_id: "wamid.HBgL..."}
        Worker->>DB: Record Message Log (Status: SENT)
    end

    Worker->>DB: Update Campaign (Status: COMPLETED)
```

# Database Entity-Relationship (ER) Diagram

This document contains the complete Entity-Relationship schema for MetaPilot database models across all 9 Django backend apps.

---

## Complete ER Diagram

```mermaid
erDiagram
    User ||--o{ AuditLog : generates
    Agency ||--o{ Tenant : manages
    Agency ||--o{ User : employs
    Tenant ||--o{ User : employs
    Tenant ||--o{ TenantConfig : owns
    Tenant ||--o{ Campaign : owns
    Tenant ||--o{ Template : owns
    Tenant ||--o{ Conversation : owns
    Tenant ||--o{ AuditLog : records

    User {
        uuid id PK
        string email UK
        string role
        string first_name
        string last_name
        boolean is_active
        datetime created_at
    }

    Agency {
        uuid id PK
        string name UK
        string slug UK
        string email
        boolean is_active
        datetime created_at
    }

    Tenant {
        uuid id PK
        uuid agency_id FK
        string name
        string slug UK
        boolean is_active
        datetime created_at
    }

    TenantConfig {
        uuid id PK
        uuid tenant_id FK
        string provider
        string key_name
        string encrypted_value
        datetime updated_at
    }

    Campaign {
        uuid id PK
        uuid tenant_id FK
        string name
        string status
        uuid template_id FK
        datetime scheduled_at
        datetime completed_at
    }

    Template {
        uuid id PK
        uuid tenant_id FK
        string name
        string category
        string language
        json components
        string status
    }

    Conversation {
        uuid id PK
        uuid tenant_id FK
        string customer_phone
        string customer_name
        string status
        datetime last_message_at
    }

    AuditLog {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string action
        string resource
        json details
        datetime created_at
    }
```

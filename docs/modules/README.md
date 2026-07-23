# Backend Modules Specification Directory

Welcome to the **Backend Modules** section of the MetaPilot documentation. Every backend Django application is documented using a uniform **15-Point Module Specification Template**.

## Core Modules Index

- **[users Module](modules/users.md)**: Custom User model, 4-tier roles (`UserRole`), managers, setup views, and CLI scripts.
- **[tenants Module](modules/tenants.md)**: Tenants, Agencies, `TenantConfig`, Fernet AES-256 encryption, `TenantMiddleware`, and `AuditLog`.
- **[campaigns Module](modules/campaigns.md)**: WhatsApp broadcast marketing campaigns, recipient targeting, and campaign states.
- **[templates Module](modules/templates.md)**: WhatsApp HSM message templates, placeholders, and approval statuses.
- **[messaging Module](modules/messaging.md)**: Customer conversations, inbound/outbound messages, and media handling.
- **[inbox Module](modules/inbox.md)**: Realtime agent inbox, Django Channels WebSockets, consumers, and event groups.
- **[chatbot Module](modules/chatbot.md)**: Platform AI assistant, WhatsApp AI auto-responders, and OpenRouter integration.
- **[scheduler Module](modules/scheduler.md)**: Celery task runner, Cron schedules, and Token Bucket rate limiter.
- **[notifications Module](modules/notifications.md)**: System alerts, unread counter badges, and notification triggers.

---

## Standardized 15-Point Specification Structure

Every module document strictly includes:
1. Purpose & Overview
2. Responsibilities
3. Directory Structure
4. Models & Database Schemas
5. Services & Business Logic
6. Serializers & Data Transfer Objects
7. Views & API Endpoints
8. Permissions & Role Rules
9. Signals & Event Listeners
10. Background Tasks & Celery Jobs
11. Data Flow & External Dependencies
12. Business Rules & Validations
13. Sequence Diagram (Mermaid)
14. Known Limitations & Technical Debt
15. Future Improvements

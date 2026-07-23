# Authentication & JWT Specification

MetaPilot authentication relies on JSON Web Tokens (JWT) implemented via `rest_framework_simplejwt`.

---

## Token Lifecycle

```mermaid
sequenceDiagram
    autonumber
    Client->>API: POST /api/auth/login/ {email, password}
    API-->>Client: {access: "<token>", refresh: "<token>", user: {...}}
    
    note over Client, API: Submits requests using Access Token (TTL: 15 mins)
    Client->>API: GET /api/dashboard/ (Authorization: Bearer <access>)
    API-->>Client: HTTP 200 OK

    note over Client, API: When Access Token expires (HTTP 401)
    Client->>API: POST /api/auth/token/refresh/ {refresh: "<token>"}
    API-->>Client: {access: "<new_access_token>"}
```

---

## Role-Based Access Control (RBAC) Hierarchy

| Role | Scope | Permitted Actions |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Global Platform | Full access to all endpoints, agencies, tenants, audit logs, setup endpoints. |
| `AGENCY_ADMIN` | Agency Level | Can manage clients/tenants created under their agency. |
| `TENANT_ADMIN` | Tenant Level | Can manage tenant settings, team members, WhatsApp configurations, and campaigns. |
| `TENANT_USER` | Operator Level | Read/write access within tenant inbox, messaging, and templates. |

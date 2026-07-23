# Security Threat Model

This document outlines MetaPilot's formal threat model, detailing trust boundaries, attack vectors, potential threat scenarios, and implemented security controls.

---

## 1. Trust Boundaries & Attack Surfaces

```mermaid
graph TD
    subgraph Untrusted External Zone
        InternetUsers["Public Internet Users"]
        MetaWebhooks["Meta Cloud API Webhook Servers"]
    end

    subgraph Boundary 1: Edge & Network Controls
        ReverseProxy["Daphne / Nginx Gateway"]
        CORS["CORS & Host Validation"]
    end

    subgraph Boundary 2: Application Isolation
        TenantMW["Tenant Isolation Middleware"]
        JWTAuth["JWT Authentication & RBAC"]
    end

    subgraph Boundary 3: Cryptographic & Storage Isolation
        FernetEngine["Fernet AES-256 Secret Encryption"]
        DB[(Isolated Database Data)]
    end

    InternetUsers -->|TLS 1.3| ReverseProxy
    MetaWebhooks -->|HMAC Verified POST| ReverseProxy
    ReverseProxy --> CORS
    CORS --> TenantMW
    TenantMW --> JWTAuth
    JWTAuth --> FernetEngine
    FernetEngine --> DB
```

---

## ️ 2. Threat Scenarios & Mitigations Matrix

| Threat Category | Potential Risk / Vector | Impact Level | Implemented Mitigation Control |
| :--- | :--- | :---: | :--- |
| **Cross-Tenant Data Leakage** | Tenant A attempts to read/modify Tenant B's contacts or messages via API manipulation | **Critical** | `TenantMiddleware` resolves tenant explicitly; QuerySets filter by `tenant_id`; API ViewSets validate tenant ownership. |
| **Meta Access Token Exposure** | Attacker dumps database or logs and steals Meta WhatsApp access tokens | **Critical** | Credentials stored using **Fernet AES-256** encryption; `FERNET_KEY` stored exclusively in env vars; values masked in logs. |
| **Spoofed Meta Webhook Inject** | Attacker sends fake incoming messages to `/api/webhooks/whatsapp/` | **High** | Mandatory `X-Hub-Signature-256` HMAC validation against tenant's App Secret before processing payload. |
| **JWT Token Hijacking** | Access token intercepted or stolen from client memory | **High** | Short access token TTL (15 mins); HTTPS enforced; refresh token rotation & blacklist on logout (`token_blacklist`). |
| **Broadcast Abuse / Spam** | Compromised user schedules millions of messages triggering Meta ban | **High** | Token Bucket Rate Limiting (default 50 msgs/sec per tenant); Super Admin quota enforcement. |
| **Brute-Force Authentication** | Attacker attempts password spraying on `/api/auth/login/` | **Medium** | Rate limiting middleware; strong password validator rules (min 8 chars, complexity checks). |

---

## 3. Key Rotation & Emergency Response

- **Fernet Encryption Key Rotation**: Executed via operational runbook [rotate-fernet-keys.md](operations/runbooks/rotate-fernet-keys.md).
- **Security Incident Escalation**: Follow policies outlined in [SECURITY.md](file:///run/media/omghante/storage1/Github@omghante/metapilot/SECURITY.md).

# Multi-Tenancy & Cryptography Architecture

MetaPilot is built from the ground up for multi-tenant isolation, supporting multi-level account hierarchies and cryptographic secret storage.

---

## 1. Account Hierarchy Model

```mermaid
graph TD
    SuperAdmin["Super Admin<br/>(Platform Owner)"]
    AgencyA["Agency A<br/>(Marketing Agency)"]
    AgencyB["Agency B<br/>(Enterprise Partner)"]
    Client1["Tenant / Client 1<br/>(Retail Org)"]
    Client2["Tenant / Client 2<br/>(Healthcare Org)"]
    Client3["Tenant / Client 3<br/>(E-Commerce)"]
    User1["Tenant Admin"]
    User2["Tenant User"]

    SuperAdmin -->|Manages| AgencyA
    SuperAdmin -->|Manages| AgencyB
    AgencyA -->|Manages| Client1
    AgencyA -->|Manages| Client2
    AgencyB -->|Manages| Client3
    Client1 --> User1
    Client1 --> User2
```

---

## 2. Tenant Resolution Middleware

Tenant resolution occurs automatically on every request via `tenants.middleware.TenantMiddleware`:

```python
class TenantMiddleware:
    """
    Middleware that resolves the active tenant for each request.
    Tenant is resolved from:
    1. X-Tenant-ID HTTP Header (Primary for API calls)
    2. JWT Token 'tenant_id' claim (Secondary for authenticated users)
    3. URL path / Query parameter (Fallback)
    """
```

Once resolved, `request.tenant` is attached to the request context. ViewSets and QuerySets automatically scope database operations:
```python
def get_queryset(self):
    return Tenant.objects.filter(id=self.request.tenant.id)
```

---

## 3. Fernet AES-256 Secret Encryption

Tenant configurations (`TenantConfig` model) store sensitive API credentials, including Meta Access Tokens and Webhook Verify Tokens.

### Cryptographic Implementation
Secrets are encrypted at rest using **Fernet symmetric encryption** (`cryptography.fernet.Fernet`), which uses:
- **AES-128 in CBC mode** with a 128-bit key for encryption.
- **HMAC using SHA256** for data authentication and integrity.

```python
@staticmethod
def get_fernet():
    key = getattr(settings, 'FERNET_KEY', '')
    if isinstance(key, str):
        key = key.encode()
    try:
        return Fernet(key)
    except (ValueError, TypeError):
        if getattr(settings, 'DEBUG', False):
            # Development fallback key
            return Fernet(b'KHS39TFFYZFLCfUNv1NNbPRZN2C1w7FKYmsl4ZcJ-Ok=')
        raise
```

### Methods:
- `config.set_value(plain_value)`: Encrypts plaintext string and stores ciphertext in `encrypted_value`.
- `config.get_value()`: Decrypts `encrypted_value` and returns plaintext.
